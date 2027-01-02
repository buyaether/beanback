<?php

namespace App\Domain;

use Carbon\Carbon;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class Shop
{
    public function __construct(public readonly string $id) {}

    public static function uuid(): string
    {
        return (string) Str::uuid();
    }

    public static function day()
    {
        return today('Asia/Jakarta');
    }

    public static function json($value): string
    {
        return json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    public static function active(bool $create = false): self
    {
        $user = auth()->user();
        $owner = hash('sha256', $user ? 'store:'.($user->owner_id ?? $user->id) : session()->getId());
        $id = DB::table('workspaces')->where('owner', $owner)->value('id');
        if (! $id && $create) {
            $id = DB::transaction(function () use ($owner) {
                $id = self::uuid();
                if (! DB::table('workspaces')->insertOrIgnore(['owner' => $owner, 'id' => $id, 'version' => self::uuid(), 'created_at' => now(), 'updated_at' => now()])) {
                    return DB::table('workspaces')->where('owner', $owner)->value('id');
                }
                $shop = new self($id);
                $shop->seed();

                return $id;
            });
        }
        abort_unless($id, 404);

        return new self($id);
    }

    public function workspace()
    {
        return DB::table('workspaces')->where('id', $this->id);
    }

    public function table(string $name): Builder
    {
        return DB::table($name)->where('workspace_id', $this->id);
    }

    public function add(string $name, array $row): int
    {
        return $this->table($name)->insertGetId(['workspace_id' => $this->id] + $row);
    }

    public function audit(string $event, ?string $mission = null, ?string $po = null): void
    {
        $user = auth()->user();
        $actor = $user ? "Akun #{$user->id} · {$user->name} ({$user->role})" : 'Demo anonim';
        $this->add('audit_logs', compact('mission', 'po', 'event', 'actor') + ['created_at' => now()]);
    }

    public function seed(): void
    {
        foreach (Demo::ITEMS as $slot => $name) {
            $this->add('ingredients', compact('slot', 'name') + ['unit' => ['L', 'L', 'kg', 'pcs', 'pcs'][$slot], 'minimum' => [1000, 1000, 250, 4, 4][$slot], 'warning' => 1, 'lifetime' => [5, 10, 30, 2, 4][$slot]]);
            $this->add('inventory_batches', ['item' => $slot, 'code' => ['FM-04', 'OM-12', 'EB-17', 'BC-11', 'PC-05'][$slot], 'remaining' => [6000, 2000, 1304, 8, 8][$slot], 'received_at' => now()->subDay(), 'expiry' => self::day()->addDays([1, 6, 30, 1, 4][$slot])->toDateString()]);
        }
        // Pre-demo delivery, not an order created by the current mission.
        $this->add('incoming_batches', ['po' => self::uuid(), 'line' => 0, 'item' => 0, 'ordered' => 2000, 'received' => 0, 'eta' => self::day()->toDateString()]);
        $this->resetCatalog();
        foreach (Demo::MENU as $slot => [$name,$price,$recipe]) {
            $this->add('menu_items', compact('slot', 'name', 'price') + ['category' => ($slot < 4 ? 'Kopi' : ($slot < 6 ? 'Pastry' : 'Paket Promo')), 'photo' => $slot, 'rain' => $slot === 0 ? 10 : 0]);
            foreach ($recipe as $item => $quantity) {
                if ($quantity) {
                    $this->add('recipes', ['menu' => $slot, 'item' => $item, 'quantity' => $quantity]);
                }
            }
        }
        for ($day = 7; $day > 0; $day--) {
            $this->recordSale([20, 8, 31, 0, 8, 6], self::day()->subDays($day)->setHour(12)->utc(), true);
        }
        $draft = Planner::start(4, 2500000, 'Jaga stok bahan tetap aman dan minimalkan sisa bahan yang cepat basi.');
        $state = $this->state();
        while ($draft['status'] === 'running') {
            $draft = Planner::step($draft, $state, true);
        }
        $this->savePlan($draft, true);
    }

    public function resetCatalog(): void
    {
        $this->table('catalog_items')->delete();
        $this->table('suppliers')->delete();
        foreach (Demo::suppliers() as $slot => [$name,$city,$lead,$shipping,$list,$available]) {
            $this->add('suppliers', compact('slot', 'name', 'city', 'lead', 'shipping', 'available') + ['category' => ['Susu', 'Susu', 'Kopi', 'Bakery'][$slot]]);
            foreach ($list as [$item,$price,$minimum,$pack]) {
                $this->add('catalog_items', compact('item', 'price', 'minimum', 'pack') + ['supplier' => $slot]);
            }
        }
    }

    // Keranjang mengikuti urutan menu aktif. Transaksi dan resep memakai slot permanen.
    public function cartBySlot(array $cart, bool $exact = false): array
    {
        $slots = $this->table('menu_items')->where('archived', false)->orderBy('slot')->pluck('slot')->all();
        Demo::check(count($cart) <= count($slots) && (! $exact || count($cart) === count($slots)), 'Menu berubah. Muat ulang kasir.');
        return array_combine(array_slice($slots, 0, count($cart)), $cart);
    }

    public function recordSale(array $cart, $time, bool $historical = false): void
    {
        $prices = $this->table('menu_items')->where('archived', false)->pluck('price', 'slot');
        $total = 0;
        foreach ($cart as $menu => $quantity) {
            Demo::check(isset($prices[$menu]), 'Menu tidak ditemukan.');
            $total += $prices[$menu] * $quantity;
        }
        Demo::check($total > 0, 'Pilih menu terlebih dahulu.');
        $sale = $this->add('pos_sales', ['sold_at' => $time, 'total' => $total, 'historical' => $historical]);
        foreach ($cart as $menu => $quantity) {
            if ($quantity) {
                $this->add('sale_lines', compact('menu', 'quantity') + ['sale_id' => $sale, 'price' => $prices[$menu]]);
            }
        }
        if ($historical) {
            return;
        }
        $allocation = $this->allocation($cart, true);
        Demo::check(!$allocation['missing'], 'Stok '.implode(', ', $allocation['missing']).' tidak cukup. Transaksi dibatalkan.');
        foreach ($allocation['lines'] as $line) {
            $this->table('inventory_batches')->where('id', $line['id'])->decrement('remaining', $line['take']);
            $this->add('stock_movements', ['batch_id'=>$line['id'], 'delta'=>-$line['take'], 'reference'=>"sale/$sale"]);
        }
    }

    public function allocation(array $cart, bool $lock = false): array
    {
        $lines = $missing = $demand = [];
        foreach ($this->table('recipes')->get() as $row) {
            $demand[$row->item] = ($demand[$row->item] ?? 0) + $row->quantity * ($cart[$row->menu] ?? 0);
        }
        ksort($demand);
        foreach ($demand as $item => $need) {
            if (! $need) {
                continue;
            }
            $batches = $this->table('inventory_batches')->where('item', $item)->where('expiry', '>=', self::day()->toDateString())->where('remaining', '>', 0)->orderBy('received_at')->orderBy('id')->when($lock, fn ($q)=>$q->lockForUpdate())->get();
            foreach ($batches as $batch) {
                $take = min($need, $batch->remaining);
                $lines[] = ['id'=>$batch->id, 'item'=>$item, 'code'=>$batch->code, 'take'=>$take];
                $need -= $take;
                if (! $need) {
                    break;
                }
            }
            if ($need) {
                $missing[] = $this->table('ingredients')->where('slot', $item)->value('name');
            }
        }

        return compact('lines','missing');
    }

    public function savePlan(array $p, bool $new = false): void
    {
        $mission = $p['id'];
        $values = ['snapshot' => self::json($p), 'status' => $p['status']];
        if ($new) {
            $this->add('agent_runs', $values + ['uuid' => $mission, 'created_at' => now()]);
        } else {
            $this->table('agent_runs')->where('uuid', $mission)->update($values);
        }
        $offset = $this->table('tool_logs')->where('mission', $mission)->count();
        foreach (array_slice($p['trace'], $offset) as $log) {
            $this->add('tool_logs', ['mission' => $mission, 'step' => $log['step'], 'tool' => $log['tool'], 'result' => self::json($log['result']), 'created_at' => now()]);
        }
    }

    public function plan(?string $uuid = null): array
    {
        $q = $this->table('agent_runs');
        if ($uuid) {
            $q->where('uuid', $uuid);
        }
        $json = $q->latest('id')->value('snapshot');
        abort_unless($json, 404);

        return json_decode($json, true);
    }

    public function orders(): array
    {
        $outbox = $this->table('outbox')->pluck('status', 'po');
        $lines = $this->table('incoming_batches')->orderBy('line')->get()->groupBy('po');
        $receipts = $this->table('receipts')->orderBy('received_at')->get()->groupBy('po');
        $orders = [];
        foreach ($this->table('purchase_orders')->orderBy('id')->get() as $order) {
            $group = json_decode($order->snapshot, true);
            foreach (($lines[$order->uuid] ?? []) as $l) {
                $group['lines'][$l->line]['received'] = $l->received / $group['lines'][$l->line]['scale'];
                $group['lines'][$l->line]['lineId'] = $l->id;
                $group['lines'][$l->line]['eta'] = $l->eta;
            }
            $arrivals = $receipts[$order->uuid] ?? collect();
            $group['notes'] = $arrivals->pluck('condition_note')->filter()->values()->all();
            $group['lastReceipt'] = $arrivals->isEmpty() ? null : Carbon::parse($arrivals->last()->received_at)->tz('Asia/Jakarta')->toDateString();
            $counts = array_column($group['lines'], 'received');
            $status = ! array_sum($counts) ? 'PENDING' : (array_sum($counts) == array_sum(array_column($group['lines'], 'qty')) ? 'RECEIVED' : 'PARTIAL');
            $orders[] = $group + ['status' => $status, 'id' => $order->uuid, 'code' => $order->code, 'mission' => $order->mission, 'message' => $outbox[$order->uuid] ?? 'FAILED', 'date' => Carbon::parse($order->created_at)->tz('Asia/Jakarta')->toDateString()];
        }

        return $orders;
    }

    public function logs(string $query = '', ?int $year = null, ?int $month = null): array
    {
        $needle = '%'.mb_strtolower($query).'%';
        $q = $this->table('audit_logs')
            ->when($query !== '', fn ($q) => $q->where(fn ($filter) => $filter
                ->whereRaw('lower(event) like ?', [$needle])
                ->orWhereRaw('lower(actor) like ?', [$needle])));

        if ($year !== null) {
            $start = Carbon::create($year, $month ?? 1, 1, 0, 0, 0, 'Asia/Jakarta');
            $end = $month !== null
                ? $start->copy()->endOfMonth()
                : $start->copy()->endOfYear();
            $q->whereBetween('created_at', [$start->copy()->utc(), $end->copy()->utc()]);
        }

        $rows = $q->latest('id')->get();

        if ($year === null && $month !== null) {
            $rows = $rows->filter(
                fn ($r) => (int) Carbon::parse($r->created_at)->tz('Asia/Jakarta')->month === $month
            )->values();
        }

        return $rows->map(fn ($r) => [
            Carbon::parse($r->created_at)->tz('Asia/Jakarta')->format('d/m/Y H:i'),
            $r->event, $r->mission, $r->po, $r->actor ?? 'Pelaku belum tercatat',
        ])->all();
    }

    public function activeBatches(): Builder
    {
        return $this->table('inventory_batches')->whereNotIn('id',
            $this->table('stock_movements')->where('reference', 'batch-delete')->select('batch_id')
        );
    }

    public function state(): array
    {
        $materials = $this->table('ingredients')->orderBy('slot')->get(['name', 'unit', 'minimum', 'warning', 'lifetime'])->map(fn ($r) => (array) $r)->all();
        $items = array_column($materials, 'name');
        $batches = $this->activeBatches()->orderBy('received_at')->orderBy('id')->get()->map(fn ($b) => [$b->item, $b->remaining, $b->code, $b->expiry, $b->origin, $b->id])->all();
        $catalog = $this->table('catalog_items')->orderBy('item')->get()->groupBy('supplier');
        $suppliers = $this->table('suppliers')->orderBy('slot')->get()->map(fn ($s) => [$s->name, $s->city, $s->lead, $s->shipping, ($catalog[$s->slot] ?? collect())->map(fn ($c) => [$c->item, $c->price, $c->minimum, $c->pack, $c->id])->all(), (bool) $s->available, $s->category,$s->contact,$s->district])->all();
        $incoming = $this->table('incoming_batches')->whereColumn('received', '<', 'ordered')->orderBy('id')->get()->map(fn ($l) => [$l->item, $l->ordered - $l->received, $l->eta])->all();
        $menu = [];
        foreach ($this->table('menu_items')->where('archived', false)->orderBy('slot')->get() as $m) {
            $menu[$m->slot] = [$m->name, $m->price, array_fill(0, count($items), 0), $m->rain, $m->category, $m->id, $m->slot, $m->photo];
        }
        foreach ($this->table('recipes')->get() as $r) {
            if (! isset($menu[$r->menu])) {
                continue;
            }
            $menu[$r->menu][2][$r->item] = $r->quantity;
        }
        $menu = array_values($menu);
        $start = self::day()->subDays(7);
        $first = $this->table('pos_sales')->min('sold_at');
        $historyDays = $first ? min(7, (int) Carbon::parse($first)->tz('Asia/Jakarta')->startOfDay()->diffInDays(self::day())) : 0;
        $ids = $this->table('pos_sales')->select('id')->where('sold_at', '>=', $start->copy()->utc())->where('sold_at', '<', self::day()->utc());
        $sales = $this->table('sale_lines')->whereIn('sale_id', $ids)->groupBy('menu')->selectRaw('menu, SUM(quantity) as servings')->pluck('servings', 'menu')->all();
        $history = $this->table('agent_runs')->latest('id')->limit(8)->pluck('snapshot')->map(fn ($json) => json_decode($json, true))->all();
        $plan = $history[0] ?? null;

        $recent = $this->table('pos_sales')->where('historical',false)->latest('id')->limit(3)->get(['id','total','sold_at'])->map(fn ($sale)=>[$sale->id,$sale->total,Carbon::parse($sale->sold_at)->tz('Asia/Jakarta')->format('d/m H:i')])->all();
        return compact('recent','items','materials','menu','batches','suppliers','incoming','sales','historyDays','plan','history') + ['version' => $this->workspace()->value('version'), 'orders' => $this->orders(), 'log' => $this->logs(), 'defaultWeather' => config('beanback.weather')];
    }
}
