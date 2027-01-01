<?php

namespace App\Domain;

use App\Integrations\AgentTools;

final class Planner
{
    public const TOOLS = ['get_inventory_batches', 'get_weather_forecast', 'calculate_menu_demand', 'search_suppliers', 'evaluate_moq_and_waste', 'generate_draft_po_pdf'];

    public static function start(int $days, int $budget, string $goal, string $note = ''): array
    {
        return compact('days', 'budget', 'goal', 'note') + ['id' => Shop::uuid(), 'date' => Shop::day()->toDateString(), 'time' => now('Asia/Jakarta')->format('H:i'), 'status' => 'running', 'step' => 0, 'trace' => [], 'groups' => [], 'missing' => [], 'analysis' => [], 'total' => 0, 'replans' => []];
    }

    public static function step(array $p, array $s, bool $seed = false): array
    {
        $step = $p['step'];
        $tool = self::TOOLS[$step];
        $start = microtime(true);
        switch ($step) {
            case 0:
                $result = ['batches' => $s['batches'], 'incoming' => $s['incoming'], 'materials' => $s['materials']];
                break;
            case 1:
                $p['weather'] = $result = AgentTools::weather($p['days'], $seed, $p['weatherMode'] ?? null);
                break;
            case 2:
                $p = array_replace($p, self::forecast($p, $s));
                $result = ['periode' => $p['period'], 'menu' => $p['averages'], 'historyDays' => $s['historyDays'], 'kebutuhan' => $p['needs'], 'per_hari' => $p['daily']];
                break;
            case 3:
                $p['candidates'] = $result = self::search($p, $s);
                break;
            case 4:
                try {
                    $choice = AgentTools::choose($p, $seed || ! $p['needs']);
                } catch (\Throwable) {
                    $p['status'] = 'failed';
                    $p['trace'][] = ['step' => 4, 'tool' => 'Gemini', 'result' => 'Gagal memilih alat. Periksa model, koneksi atau kuota lalu coba lagi.'];

                    return $p;
                }
                $p['agent'] = $choice['source'];
                $tool = $choice['tool'];
                $p['excluded'] = $choice['excluded'];
                $p = array_replace($p, self::optimize($p, $s));
                $result = ['keputusan' => $choice, 'rencana_ulang' => $p['replans'], 'pesanan' => $p['groups'], 'kekurangan' => $p['missing'], 'total' => $p['total']];
                break;
            case 5:
                $p['status'] = $p['missing'] || $p['total'] > $p['budget'] ? 'blocked' : ($p['total'] ? 'pending' : 'empty');
                $result = ['status' => $p['status'], 'total' => $p['total'], 'draf' => array_map(fn ($k) => '/missions/'.$p['id'].'/draft/'.$k.'/pdf', array_keys($p['groups']))];
                break;
        }
        $p['step']++;
        $p['trace'][] = compact('step', 'tool', 'result') + ['ms' => (int) round(1000 * (microtime(true) - $start))];

        return $p;
    }

    public static function forecast(array $p, array $s): array
    {
        $day = Shop::day();
        $period = $s['sales'] ? $day->copy()->subDays(max(1, $s['historyDays']))->format('d/m/Y').' – '.$day->copy()->subDay()->format('d/m/Y').' WIB · Kasir' : 'Profil simulasi · riwayat kosong';
        $averages = [];
        foreach ($s['menu'] as $index => $menu) {
            $m = $menu[6] ?? $index;
            $averages[$menu[0]] = $s['sales'] ? ($s['sales'][$m] ?? 0) / max(1, $s['historyDays']) : ([20, 8, 31, 0, 8, 6][$m] ?? 0);
        }
        $daily = $analysis = $needs = [];
        foreach ($s['materials'] as $i => $material) {
            $scale = $material['unit'] === 'pcs' ? 1 : 1000;
            $lots = [];
            foreach ($s['batches'] as [$item,$qty,,$expiry]) {
                if ($item === $i) {
                    $lots[] = [$qty, $expiry, false];
                }
            }
            $base = $rain = $used = $arrival = $short = 0;
            $deadline = null;
            for ($d = 0; $d < $p['days']; $d++) {
                $date = $day->copy()->addDays($d)->toDateString();
                foreach ($s['incoming'] as [$item,$amount,$eta]) {
                    if ($item === $i && $eta === $date) {
                        $lots[] = [$amount, $day->copy()->addDays($d + $material['lifetime'])->toDateString(), true];
                    }
                }
                $normal = $adjust = 0;
                foreach ($s['menu'] as [$name,,$recipe,$factor]) {
                    $n = $averages[$name] * ($recipe[$i] ?? 0);
                    $normal += $n;
                    if ($p['weather']['rain'][$d]) {
                        $adjust += $n * $factor / 100;
                    }
                }
                $count = (int) round($normal + $adjust);
                $base += (int) round($normal);
                $rain += $count - (int) round($normal);
                $left = $count;
                foreach ($lots as &$lot) {
                    if ($lot[1] < $date) {
                        continue;
                    }
                    $take = min($lot[0], $left);
                    $lot[0] -= $take;
                    $left -= $take;
                    if ($lot[2]) {
                        $arrival += $take;
                    } else {
                        $used += $take;
                    }
                    if (! $left) {
                        break;
                    }
                }
                unset($lot);
                if ($left) {
                    $deadline ??= $d + 1;
                }
                $short += $left;
                $daily[$date][$material['name']] = ['pemakaian' => $count / $scale, 'kurang' => $left / $scale];
            }
            $analysis[] = [$base / $scale, $rain / $scale, $used / $scale, $arrival / $scale, $short / $scale];
            if ($short) {
                $needs[$i] = ['name' => $material['name'], 'qty' => $short / $scale, 'unit' => $material['unit'], 'scale' => $scale, 'deadline' => $deadline, 'first' => $day->copy()->addDays($deadline - 1)->toDateString()];
            }
        }

        return compact('period', 'averages', 'analysis', 'daily', 'needs');
    }

    public static function targets(string $note, array $materials, array $inputs): array
    {
        $targets = [];
        foreach ($materials as $i => $material) {
            $name = preg_quote($material['name'], '/');
            $unit = preg_quote($material['unit'], '/');
            $value = $inputs[$i] ?? null;
            if (preg_match("/(?:^|[;\n.])\s*(?:kurangi|ubah|tambah|naikkan|atur)?\s*$name\s+(?:menjadi|jadi|sebanyak|ke)\s+(\d+)\s*(?:$unit)?\s*(?=[;\n]|\.(?:\s|$)|$)/iu", $note, $matches)) {
                Demo::check($value === null || (int)$value === (int)$matches[1], 'Samakan target dan catatan revisi.');
                $value = $matches[1];
            }
            if ($value !== null) {
                Demo::check((int)$value <= 10000, 'Target maksimal 10.000 per bahan.');
                $targets[$i] = (int)$value;
            }
        }

        return $targets;
    }

    public static function search(array $p, array $s): array
    {
        $options = [];
        foreach ($p['needs'] as $i => $need) {
            $options[$i] = [];
            foreach ($s['suppliers'] as $id => [$name,,$lead,$shipping,$catalog,$available]) {
                foreach ($catalog as [$item,$price,$min,$pack]) {
                    if ($item !== $i) {
                        continue;
                    }
                    $target = $p['targets'][$i] ?? $need['qty'];
                    $qty = $target ? (int) ceil(max($min, $target) / $pack) * $pack : 0;
                    $cost = $qty * $price + $shipping;
                    $reason = ! $available ? 'stok habis' : ($lead > $need['deadline'] ? 'terlambat' : '');
                    if (isset($p['preferred'][$i]) && (int)$p['preferred'][$i] !== $id) {
                        $reason = 'di luar pilihan revisi';
                    }
                    $options[$i][] = compact('id', 'name', 'price', 'min', 'pack', 'qty', 'cost', 'shipping', 'lead', 'reason');
                }
            }
        }

        return $options;
    }

    public static function optimize(array $p, array $s): array
    {
        $groups = $missing = $replans = $options = [];
        $comparison = null;
        $adapt = [];
        foreach ($p['needs'] as $i => $need) {
            if (($p['targets'][$i] ?? null) === 0) {
                $missing[] = $need['name'].' dikecualikan, kebutuhan '.$need['qty'].' '.$need['unit'];
                continue;
            }
            $all = $p['candidates'][$i];
            foreach ($all as $c) {
                if ($c['reason'] || in_array($c['id'], $p['excluded'], true)) {
                    $adapt[] = $c['name'].' · '.($c['reason'] ?: 'dikecualikan');

                    continue;
                }
                $options[$i][] = $c;
            }
            if (empty($options[$i])) {
                $missing[] = $need['name'].' ('.$need['qty'].' '.$need['unit'].')';
            }
        }
        if ($adapt) {
            $replans[] = 'REPLANNING · '.implode(', ', array_unique($adapt)).'. Pencarian diulang dengan pemasok yang memenuhi syarat.';
        }
        // One best basket per set of covered ingredients. Process each supplier once.
        $best = [0 => ['cost' => 0, 'surplus' => 0, 'lines' => []]];
        $bySupplier = [];
        $target = 0;
        foreach ($options as $i => $list) {
            $target |= 1 << $i;
            foreach ($list as $c) {
                $bySupplier[$c['id']][$i] = $c;
            }
        }
        foreach ($bySupplier as $list) {
            $next = $best;
            foreach ($best as $mask => $basket) {
                $available = array_filter($list, fn ($i) => ! ($mask & (1 << $i)), ARRAY_FILTER_USE_KEY);
                $variants = [$basket];
                foreach ($available as $i => $c) {
                    foreach ($variants as $variant) {
                        $variant['lines'][$i] = $c;
                        $variant['cost'] += $c['qty'] * $c['price'];
                        $variant['surplus'] += $c['qty'] - $p['needs'][$i]['qty'];
                        $variants[] = $variant;
                    }
                }
                foreach (array_slice($variants, 1) as $v) {
                    $key = $mask;
                    foreach ($v['lines'] as $i => $_) {
                        $key |= 1 << $i;
                    }
                    $v['cost'] += reset($list)['shipping'];
                    if (! isset($next[$key]) || [$v['cost'], $v['surplus']] < [$next[$key]['cost'], $next[$key]['surplus']]) {
                        $next[$key] = $v;
                    }
                }
            }
            $best = $next;
        }
        $winner = $best[$target]['lines'];
        ksort($winner);
        foreach ($winner as $i => $c) {
            $id = $c['id'];
            $need = $p['needs'][$i];
            if ($c['qty'] < $need['qty']) {
                $missing[] = $need['name'].' kurang '.round($need['qty'] - $c['qty'], 3).' '.$need['unit'];
            }
            $groups[$id] ??= ['supplier' => $id, 'name' => $c['name'], 'lead' => $c['lead'], 'shipping' => $c['shipping'], 'lines' => [], 'total' => $c['shipping']];
            $groups[$id]['lines'][] = $c + ['i' => $i, 'received' => 0, 'scale' => $need['scale'], 'unit' => $need['unit'], 'options' => $options[$i]];
            $groups[$id]['total'] += $c['qty'] * $c['price'];
            if ($i === 0) {
                $alt = collect($options[$i])->where('id', '!=', $id)->sortBy('cost')->first();
                if ($alt && $alt['cost'] > $c['cost']) {
                    $extra = max(0, $alt['qty'] - $c['qty']);
                    $comparison = ['supplier' => $alt['name'], 'saving' => $alt['cost'] - $c['cost'], 'extra' => $extra, 'value' => $extra * $alt['price']];
                    if ($extra) {
                        $replans[] = "REPLANNING · MOQ {$alt['name']} menyebabkan surplus $extra L. Pilih {$c['name']}.";
                    }
                }
            }
        }
        $groups = array_values($groups);
        $total = array_sum(array_column($groups,'total'));

        return compact('groups','missing','comparison','total','replans');
    }
}
