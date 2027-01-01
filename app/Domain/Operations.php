<?php

namespace App\Domain;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class Operations
{
    public function __construct(private Shop $shop) {}

    public function execute(Request $r): array
    {
        $db = $this->shop;
        $action = $r->input('action');
        $user = $r->user();
        if (! config('beanback.demo')) {
            abort_if(in_array($action, ['simulate', 'catalogReset', 'reset'], true), 403);
        }
        if ($user) {
            abort_if(!$user->enabled || $action === 'reset', 403);
            abort_if($action === 'approve' && $user->role !== 'Owner', 403);
            abort_if($user->role === 'Kasir' && $action !== 'sale', 403);
        }
        $r->validate(['version' => 'required|uuid', 'action' => 'required|string', 'id' => 'sometimes|integer|min:0', 'item' => 'sometimes|integer|min:-1', 'mission' => 'nullable|uuid']);

        $key = $r->header('Idempotency-Key') ?: Shop::uuid();
        Demo::check(is_string($key) && strlen($key) <= 128, 'Kunci permintaan tidak valid.');
        $fingerprint = hash('sha256', Shop::json($r->except('_token')));
        // Do not hold a database transaction while calling external services.
        $next = null;
        if ($action === 'step') {
            $snapshot = $db->state();
            if ($snapshot['version'] === $r->version && $snapshot['plan']['status'] === 'running') {
                $next = Planner::step($snapshot['plan'], $snapshot);
            }
        }

        return DB::transaction(function () use ($db, $action, $r, $key, $fingerprint, $next) {
            $workspace = $db->workspace()->lockForUpdate()->first();
            abort_unless($workspace, 409);
            $previous = $db->table('request_keys')->where('request_key', $key)->first();
            if ($previous) {
                abort_unless($previous->fingerprint === $fingerprint, 409, 'Kunci sudah digunakan untuk permintaan lain.');

                return json_decode($previous->result, true);
            }
            $s = $db->state();
            $plan = $s['plan'];
            if ($r->version !== $workspace->version) {
                $approved = $db->table('approvals')->where('version', $r->version)->where('decision', 'approve')->value('mission');
                if ($action === 'approve' && $approved && (! $r->filled('mission') || $r->mission === $approved)) {
                    return ['orders' => array_column(array_filter($s['orders'], fn ($o) => $o['mission'] === $approved), 'id'), 'version' => $workspace->version];
                }
                if ($r->is('api/*')) {
                    abort(409, 'Versi data berubah.');
                }
                Demo::check(false, 'Data berubah. Muat ulang halaman untuk melihat data terbaru.');
            }
            if ($action === 'reset') {
                session()->forget('demo');
                $db->workspace()->delete();

                return ['version' => Shop::active(true)->workspace()->value('version')];
            }
            if ($r->filled('mission')) {
                abort_unless($r->mission === $plan['id'], 409);
            }
            if ($action === 'step' && $plan['date'] !== Shop::day()->toDateString()) {
                Demo::check(false, 'Tanggal bisnis telah berubah. Jalankan misi baru.');
            }
            $id = $r->integer('id', -1);
            $item = $r->integer('item', -1);
            $event = '';
            $new = false;
            $ids = [];
            $po = null;
            switch ($action) {
                case 'plan':
                case 'revise':
                    if ($action === 'revise') {
                        Demo::check($plan['status'] === 'pending', 'Draf tidak lagi dapat direvisi.');
                        $r->validate(['note' => 'required|string|max:300']);
                        $db->add('approvals', ['mission' => $plan['id'], 'version' => $r->version, 'decision' => 'revise', 'decided_at' => now()]);
                    }
                    $seed = $db->table('agent_runs')->min('id');
                    if ($db->table('agent_runs')->where('id', '!=', $seed)->where('created_at', '>=', now()->subMinutes(10))->count() >= 5) {
                        if ($r->is('api/*')) {
                            abort(429, 'Batas lima misi per sepuluh menit tercapai.', ['Retry-After' => '600']);
                        }
                        Demo::check(false, 'Sudah ada lima misi dalam sepuluh menit. Coba lagi nanti.');
                    }
                    $r->validate(['days' => 'required|integer|in:2,4,7', 'budget' => 'required|integer|min:1|max:999999999', 'goal' => 'required|string|max:300', 'note' => 'nullable|string|max:300']);
                    if (in_array($plan['status'], ['pending', 'running', 'failed'])) {
                        $plan['status'] = $action === 'revise' ? 'revised' : 'stale';
                        $db->savePlan($plan);
                    }
                    $parent = $plan['id'];
                    $plan = Planner::start($r->integer('days'), $r->integer('budget'), $r->goal, $r->note ?? '');
                    $r->validate(['weatherMode' => 'nullable|in:live,fixture']);
                    $plan['weatherMode'] = $r->input('weatherMode') ?? ($action === 'revise' ? ($s['plan']['weatherMode'] ?? config('beanback.weather')) : config('beanback.weather'));
                    $plan['parent'] = $parent;
                    if ($action === 'revise') {
                        $r->validate(['targets'=>'sometimes|array|max:'.count($s['materials']),'targets.*'=>'nullable|integer|between:0,10000','preferred'=>'sometimes|array|max:'.count($s['materials']),'preferred.*'=>'nullable|integer|min:0|max:'.(count($s['suppliers'])-1)]);
                        $plan['targets'] = Planner::targets($plan['note'], $s['materials'], $r->input('targets', []));
                        $plan['preferred'] = $r->input('preferred', []);
                    }
                    $new = true;
                    $event = 'Misi pengadaan · '.$plan['days'].' hari';
                    break;
                case 'step':
                    Demo::check($next !== null, 'Langkah ini sudah selesai.');
                    $plan = $next;
                    if ($plan['status'] !== 'running') {
                        $event = 'Hasil perencanaan · '.$plan['status'];
                    }
                    break;
                case 'retry':
                    Demo::check($plan['status'] === 'failed', 'Tidak ada misi gagal.');
                    $plan['status'] = 'running';
                    $event = 'Coba Lagi · Gemini';
                    break;
                case 'approve':
                case 'reject':
                    Demo::check($plan['status'] === 'pending' && $plan['total'] > 0 && $plan['total'] <= $plan['budget'], 'Draf tidak dapat dieksekusi.');
                    if ($action === 'approve') {
                        $fresh = Planner::forecast($plan, $s);
                        $current = array_replace($plan, $fresh);
                        $current['candidates'] = Planner::search($current, $s);
                        $result = Planner::optimize($current, $s);
                        Demo::check($plan['date'] === Shop::day()->toDateString() && $plan['analysis'] == $fresh['analysis'] && $result['groups'] == $plan['groups'] && ! $result['missing'] && $result['total'] === $plan['total'], 'Data berubah. Hitung ulang sebelum menyetujui.');
                    }
                    $db->add('approvals', ['mission' => $plan['id'], 'decision' => $action, 'version' => $r->version, 'decided_at' => now()]);
                    $plan['status'] = $action === 'approve' ? 'approved' : 'rejected';
                    if ($action === 'approve') {
                        $ids = $this->purchase($plan);
                    }
                    $event = $ids ? 'Misi disetujui · '.count($ids).' PO dibuat' : 'Misi ditolak';
                    break;
                case 'editBatch':
                case 'deleteBatch':
                    $batch = $db->activeBatches()->where('id', $id)->lockForUpdate()->first();
                    abort_unless($batch, 404);
                    $unit = $s['materials'][$batch->item]['unit'];
                    $scale = $unit === 'pcs' ? 1 : 1000;
                    $remaining = 0;
                    $expiry = $batch->expiry;
                    $delete = $action === 'deleteBatch';
                    if (! $delete) {
                        $r->validate(['qty' => 'required|numeric|min:0|max:10000', 'expiry' => 'required|date_format:Y-m-d']);
                        $raw = $r->qty * $scale;
                        $remaining = (int) round($raw);
                        Demo::check(abs($remaining - $raw) < 0.0000001, 'Gunakan jumlah bulat dalam mL, g atau pcs.');
                        $expiry = $r->expiry;
                        Demo::check(! $batch->roast || $expiry >= $batch->roast, 'Batas pakai tidak boleh sebelum tanggal sangrai '.$batch->roast.'.');
                    }
                    $db->table('inventory_batches')->where('id', $id)->update(compact('remaining', 'expiry'));
                    $db->add('stock_movements', [
                        'batch_id' => $id, 'delta' => $remaining - $batch->remaining,
                        'reference' => $delete ? 'batch-delete' : 'batch-edit',
                    ]);
                    $event = ($delete ? 'Batch dihapus' : 'Batch dikoreksi').' · '.$batch->code
                        .' · '.($batch->remaining / $scale).' → '.($remaining / $scale).' '.$unit
                        .' · batas pakai '.$batch->expiry.' → '.$expiry;
                    break;
                case 'ingredient':
                case 'batch':
                    if ($action === 'ingredient' || $r->boolean('newMaterial')) {
                        $r->validate(['name' => 'required|string|max:60', 'unit' => 'required|in:L,kg,pcs', 'minimum' => 'required|integer|between:0,9999999', 'warning' => 'required|integer|between:0,365', 'lifetime' => 'required|integer|between:1,3650']);
                        Demo::check(! in_array(mb_strtolower($r->name), array_map('mb_strtolower', $s['items'])), 'Nama bahan sudah digunakan.');
                        $item = count($s['items']);
                        $material = $r->only('name', 'unit', 'minimum', 'warning', 'lifetime');
                        $db->add('ingredients', ['slot' => $item] + $material);
                        $event = 'Bahan baru · '.$r->name;
                        if ($action === 'ingredient') {
                            break;
                        }
                    } else {
                        $material = $s['materials'][$item] ?? null;
                        Demo::check((bool) $material, 'Bahan tidak ditemukan.');
                    }
                    $r->validate(['qty' => 'required|numeric|min:0.001|max:10000', 'expiry' => 'nullable|required_without:roast|date_format:Y-m-d', 'roast' => 'nullable|required_without:expiry|date_format:Y-m-d|before_or_equal:'.Shop::day()->toDateString()]);
                    $qty = $r->qty * ($material['unit'] === 'pcs' ? 1 : 1000);
                    Demo::check(abs(round($qty) - $qty) < 0.0000001, 'Gunakan jumlah bulat dalam mL, g atau pcs.');
                    $expiry = $r->expiry ?? Carbon::parse($r->roast)->addDays((int) $material['lifetime'])->toDateString();
                    Demo::check(! $r->roast || $expiry >= $r->roast, 'Batas pakai mendahului tanggal sangrai.');
                    $r->validate(['origin'=>'nullable|integer|min:0|max:'.(count($s['suppliers'])-1)]);
                    $origin = $r->filled('origin') ? $s['suppliers'][$r->origin][0] : null;
                    $batchId = $this->batch($item, (int) round($qty), $expiry, $r->roast, 'manual', $origin);
                    $code = $db->table('inventory_batches')->where('id', $batchId)->value('code');
                    $event = 'Batch ditambahkan · '.$material['name']." · $code · +{$r->qty} ".$material['unit'];
                    break;
                case 'supplier':
                    $r->validate(['contact'=>'nullable|string|max:60','district'=>'nullable|string|max:60','name' => 'required|string|max:60', 'category' => 'nullable|string|max:50', 'city' => 'required|string|max:40', 'lead' => 'required|integer|between:0,30', 'shipping' => 'required|integer|between:0,999999']);
                    $db->add('suppliers', $r->only('name', 'contact', 'district', 'city', 'lead', 'shipping') + ['category' => $r->category ?? 'Umum', 'slot' => count($s['suppliers']), 'available' => true]);
                    $event = 'Pemasok ditambahkan';
                    break;
                case 'catalogReset':
                    $db->resetCatalog();
                    $event = 'Katalog dipulihkan';
                    break;
                case 'toggle':
                case 'catalog':
                case 'delete':
                    $supplier = $s['suppliers'][$id] ?? null;
                    Demo::check((bool) $supplier, 'Pemasok tidak ditemukan.');
                    if ($action === 'toggle') {
                        $r->validate(['available' => 'sometimes|boolean']);
                        $db->table('suppliers')->where('slot', $id)->update(['available' => $r->has('available') ? $r->boolean('available') : ! $supplier[5]]);
                    } else {
                        Demo::check(isset($s['items'][$item]), 'Bahan tidak ditemukan.');
                        $where = ['supplier' => $id, 'item' => $item, 'workspace_id' => $db->id];
                        if ($action === 'delete') {
                            $db->table('catalog_items')->where($where)->delete();
                        } else {
                            $r->validate(['price' => 'required|integer|between:1,9999999', 'min' => 'required|integer|between:1,1000', 'pack' => 'required|integer|between:1,1000']);
                            $db->table('catalog_items')->updateOrInsert($where, ['minimum' => $r->min, 'pack' => $r->pack, 'price' => $r->price]);
                        }
                    }
                    $event = 'Katalog diperbarui · '.$supplier[0];
                    break;
                case 'createMenu':
                case 'editMenu':
                case 'deleteMenu':
                    $event = $this->manageMenu($r, $s, $action, $id);
                    break;
                case 'sale':
                    $r->validate(['cart' => 'required|array|list', 'cart.*' => 'integer|min:0|max:100']);
                    $db->recordSale($db->cartBySlot($r->cart), now());
                    $event = 'Pesanan kasir dicatat';
                    break;
                case 'simulate':
                    Demo::check($db->table('menu_items')->where('slot', 2)->where('archived', false)->where('name', 'Americano')->exists(), 'Menu Americano tidak tersedia. Gunakan kasir untuk mencatat pesanan.');
                    for ($n = 0; $n < 10; $n++) {
                        $db->recordSale([2 => 1], now());
                    }
                    $event = '10 transaksi Americano dicatat';
                    break;
                case 'receive':
                case 'retryMessage':
                    $order = $s['orders'][$id] ?? null;
                    Demo::check((bool) $order, 'PO tidak ditemukan.');
                    $po = $order['id'];
                    if ($action === 'retryMessage') {
                        Demo::check($order['message'] === 'FAILED', 'Hanya pesan gagal yang bisa diulang.');
                        $db->table('outbox')->where('po', $po)->increment('attempts', 1, ['status' => 'SIMULATED']);
                        $event = $order['code'].' · pengiriman ulang disimulasikan';
                    } else {
                        $event = $this->receive($order, $r, $key);
                    }
                    break;
                default:abort(404);
            }
            if (! in_array($action, ['plan', 'revise', 'step', 'retry', 'approve', 'reject', 'retryMessage']) && in_array($plan['status'], ['pending', 'blocked', 'empty', 'running', 'failed'])) {
                $plan['status'] = 'stale';
                $plan['change'] = $event;
            }
            $db->savePlan($plan, $new);
            if ($event) {
                $db->audit($event, isset($order) ? $order['mission'] : $plan['id'], $po);
            }
            $version = Shop::uuid();
            $db->workspace()->update(['version' => $version, 'updated_at' => now()]);
            $result = ['version' => $version, 'mission' => $plan['id'], 'status' => $plan['status'], 'orders' => $ids];
            $db->add('request_keys', ['request_key' => $key, 'fingerprint' => $fingerprint, 'result' => Shop::json($result)]);

            return $result;
        }, 3);
    }

    private function purchase(array $plan): array
    {
        $db = $this->shop;
        $ids = [];
        foreach ($plan['groups'] as $group) {
            $po = Shop::uuid();
            $ids[] = $po;
            $code = sprintf('PO-%03d', $db->table('purchase_orders')->count() + 1);
            $db->add('purchase_orders', ['uuid' => $po, 'mission' => $plan['id'], 'supplier' => $group['supplier'], 'code' => $code, 'snapshot' => Shop::json($group), 'created_at' => now()]);
            // Request delivery on the first day the basket is needed, before consumption.
            $firstDay = min(array_map(fn ($l) => $plan['needs'][$l['i']]['deadline'], $group['lines']));
            foreach ($group['lines'] as $line => $l) {
                $db->add('incoming_batches', ['po' => $po, 'line' => $line, 'item' => $l['i'], 'ordered' => $l['qty'] * $l['scale'], 'received' => 0, 'eta' => Shop::day()->addDays($firstDay - 1)->toDateString()]);
            }
            $status = config('beanback.fail_message') ? 'FAILED' : 'SIMULATED';
            $db->add('outbox', ['po' => $po, 'status' => $status, 'attempts' => 1]);
            $db->audit("$code · ".$group['name']." · $status", $plan['id'], $po);
        }

        return $ids;
    }

    private function manageMenu(Request $r, array $state, string $action, int $id): string
    {
        $db = $this->shop;
        $current = null;
        if ($action !== 'createMenu') {
            $current = $db->table('menu_items')->where('id', $id)->where('archived', false)->lockForUpdate()->first();
            abort_unless($current, 404);
            if ($action === 'deleteMenu') {
                $db->table('menu_items')->where('id', $id)->update(['archived' => true]);
                return 'Menu dihapus · '.$current->name;
            }
        }
        $values = $r->validate([
            'name' => 'required|string|max:60',
            'price' => 'required|integer|between:1,9999999',
            'category' => 'required|in:Kopi,Non-Kopi,Pastry,Paket Promo',
            'photo' => 'required|integer|between:-1,7',
            'recipe' => 'required|array|list|size:'.count($state['items']),
            'recipe.*' => 'required|integer|between:0,999999',
        ]);
        $recipe = $values['recipe'];
        unset($values['recipe']);
        Demo::check(array_sum($recipe) > 0, 'Isi takaran minimal satu bahan untuk resep ini.');
        foreach ($state['menu'] as $menu) {
            Demo::check($menu[5] === $current?->id || mb_strtolower($menu[0]) !== mb_strtolower($values['name']), 'Nama menu sudah dipakai. Pilih nama lain.');
        }
        if ($current) {
            $slot = $current->slot;
            $db->table('menu_items')->where('id', $id)->update($values);
            $db->table('recipes')->where('menu', $slot)->delete();
        } else {
            $slot = ($db->table('menu_items')->max('slot') ?? -1) + 1;
            $db->add('menu_items', $values + ['slot' => $slot, 'rain' => 0]);
        }
        foreach ($recipe as $item => $quantity) {
            if ($quantity > 0) {
                $db->add('recipes', compact('item', 'quantity') + ['menu' => $slot]);
            }
        }
        return ($current ? 'Menu diperbarui' : 'Menu ditambahkan').' · '.$values['name'].' · Menu #'.$slot;
    }

    private function batch(int $item, int $qty, string $expiry, ?string $roast, string $ref, ?string $origin): int
    {
        $db = $this->shop;
        $code = ($ref === 'manual' ? 'BB-' : 'POB-').($db->table('inventory_batches')->count() + 1);
        $id = $db->add('inventory_batches', compact('origin','item', 'code', 'expiry', 'roast') + ['remaining' => $qty, 'received_at' => now()]);
        $db->add('stock_movements', ['batch_id' => $id, 'delta' => $qty, 'reference' => $ref]);

        return $id;
    }

    private function receive(array $order, Request $r, string $key): string
    {
        $db = $this->shop;
        $r->validate(['amounts' => 'required|array|list|size:'.count($order['lines']), 'amounts.*' => 'numeric|between:0,9999999', 'condition_note'=>'nullable|string|max:300','expiry' => 'nullable|date_format:Y-m-d', 'expiries' => 'sometimes|array', 'expiries.*' => 'nullable|date_format:Y-m-d']);
        $received = [];
        $receipt = $db->add('receipts', ['condition_note'=>$r->condition_note,'po' => $order['id'], 'request_key' => $key, 'received_at' => now()]);
        foreach ($order['lines'] as $k => $l) {
            $q = (float) $r->amounts[$k];
            if (! $q) {
                continue;
            }
            $incoming = $db->table('incoming_batches')->where('id', $l['lineId'])->lockForUpdate()->first();
            $raw = $q * $l['scale'];
            $delta = (int) round($raw);
            Demo::check($delta > 0 && abs($raw - $delta) < 0.0000001, 'Gunakan jumlah bulat dalam mL, g atau pcs.');
            $left = $incoming->ordered - $incoming->received - $delta;
            Demo::check($left >= 0, 'Jumlah melebihi sisa PO.');
            $db->table('incoming_batches')->where('id', $incoming->id)->increment('received', $delta);
            $expiry = $r->expiries[$k] ?? $r->expiry;
            Demo::check((bool) $expiry, 'Isi batas pakai setiap bahan yang diterima.');
            $batch = $this->batch($l['i'], $delta, $expiry, null, $order['code'], $order['name']);
            $db->add('receipt_lines',['receipt_id' => $receipt, 'line' => $k, 'quantity' => $delta, 'batch_id' => $batch]);
            $code = $db->table('inventory_batches')->where('id', $batch)->value('code');
            $received[] = $code.' · '.$db->table('ingredients')->where('slot',$l['i'])->value('name').' +'.$q.' '.$l['unit'].' (sisa '.($left / $l['scale']).')';
        }
        Demo::check((bool) $received,'Isi jumlah barang yang diterima.');

        return $order['code'].' diterima · '.implode(', ',$received);
    }
}
