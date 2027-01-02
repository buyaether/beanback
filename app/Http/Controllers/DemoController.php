<?php

namespace App\Http\Controllers;

use App\Domain\Operations;
use App\Domain\Shop;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DemoController extends Controller
{
    public function show(Request $request)
    {
        $data = Shop::active(true)->state();
        $form = $request->route('form');
        $id = $item = null;
        if ($form === 'editMenu') {
            $id = (int) $request->route('menu');
            abort_unless(in_array($id, array_column($data['menu'], 5), true), 404);
        } elseif ($form === 'editBatch') {
            $id = (int) $request->route('batch');
            abort_unless(in_array($id, array_column($data['batches'], 5), true), 404);
        } elseif (in_array($form, ['catalog', 'edit'], true)) {
            $id = (int) $request->route('supplier');
            abort_unless(isset($data['suppliers'][$id]), 404);
            if ($form === 'edit') {
                $item = (int) $request->route('item');
                abort_unless(in_array($item, array_column($data['suppliers'][$id][4], 0), true), 404);
            }
        } elseif ($form === 'receive') {
            $id = array_search($request->route('order'), array_column($data['orders'], 'id'), true);
            abort_if($id === false, 404);
            if (! collect($data['orders'][$id]['lines'])->contains(fn ($line) => $line['received'] < $line['qty'])) {
                return redirect('/orders');
            }
        } elseif ($form === 'revise' && $data['plan']['status'] !== 'pending') {
            return redirect('/command-center');
        }

        $role = $request->user()?->role;
        if ($role === 'Kasir') {
            $data = array_intersect_key($data, array_flip(['version','materials','batches','recent','items','menu']));
            $data['plan'] = [];
            $data['log'] = [['','Pesanan kasir dicatat']];
        }
        return Inertia::render('Workspace', [
            'role' => $role,
            'demoMode' => config('beanback.demo'),
            'hasPhoto' => (bool) $request->user()?->avatar,
            'accountName' => $request->user()?->name,
            'path' => $request->route('section'), 'data' => $data,
            'entry' => $form ? compact('form', 'id', 'item') : null,
            'items' => $data['items'], 'menu' => $data['menu'],
            'today' => today('Asia/Jakarta')->toDateString(),
        ]);
    }

    public function preview(Request $request)
    {
        $values = $request->validate(['cart'=>'required|array|list','cart.*'=>'integer|between:0,100']);

        $shop = Shop::active();
        return response()->json($shop->allocation($shop->cartBySlot($values['cart'], true)))->header('Cache-Control','private, no-store');
    }

    public function update(Request $r)
    {
        $result = (new Operations(Shop::active()))->execute($r);
        if ($r->is('api/*')) {
            if (($result['status'] ?? null) === 'failed') {
                return response()->json($result + ['code' => 'AGENT_FAILED', 'message' => 'Periksa layanan Gemini lalu coba lagi.', 'fieldErrors' => [], 'requestId' => Shop::uuid()], 503);
            }

            return response()->json($result);
        }

        return match ($r->action) {
            'createMenu', 'editMenu', 'deleteMenu' => redirect('/pos/menu'),
            'reset','revise' => redirect('/command-center'),
            'batch', 'editBatch', 'deleteBatch' => redirect('/inventory'),
            'supplier', 'catalog' => redirect('/suppliers'),
            'receive' => redirect('/orders'),

            default => back(),
        };
    }

    public function pdf(string $id)
    {
        $data = Shop::active()->state();
        $order = collect($data['orders'])->firstWhere('id', $id);
        abort_unless($order, 404);

        return Pdf::loadView('order', ['order' => $order, 'items' => $data['items']])->download($order['code'].'.pdf')->header('Cache-Control', 'private, no-store');
    }

    public function csv()
    {
                $filters = request()->validate([
            'q' => 'nullable|string|max:120',
            'year' => 'nullable|integer|between:2000,2100',
            'month' => 'nullable|integer|between:1,12',
        ]);
        $rows = Shop::active()->logs(
            (string) ($filters['q'] ?? ''),
            isset($filters['year']) ? (int) $filters['year'] : null,
            isset($filters['month']) ? (int) $filters['month'] : null,
        );

        return response()->streamDownload(function () use ($rows) {
            $file = fopen('php://output', 'w');
            foreach ([['WIB', 'Aktivitas', 'Misi', 'PO', 'Pelaku'], ...$rows] as $row) {
                fputcsv($file, $row, ',', '"', '');
            }
            fclose($file);
        }, 'beanback-audit.csv', ['Content-Type' => 'text/csv', 'Cache-Control' => 'no-store']);
    }

    public function draft(string $mission, int $index)
    {
        $db = Shop::active();
        $p = $db->plan($mission);
        abort_unless(isset($p['groups'][$index]) && $p['step'] === 6, 404);
        $order = $p['groups'][$index] + ['code' => 'DRAF-'.($index + 1), 'date' => $p['date']];

        return Pdf::loadView('order', ['order' => $order, 'items' => $db->state()['items']])->download($order['code'].'.pdf')->header('Cache-Control', 'private, no-store');
    }

    public function api(Request $r)
    {
        $action = $r->route('operation');
        $db = Shop::active($action === 'session');
        $s = $db->state();
        $mission = $r->route('mission');
        if ($mission) {
            $db->plan($mission);
        }
        if ($r->route('order')) {
            $id = array_search($r->route('order'), array_column($s['orders'], 'id'), true);
            abort_if($id === false, 404);
            $r->merge(['id' => $id]);
        }
        if ($action === 'session' || $r->isMethod('get')) {
            return response()->json(['version' => $s['version'], 'data' => match ($action) {
                'session' => ['mission' => $s['plan']['id']],
                'inventory' => ['ingredients' => $s['materials'], 'batches' => $s['batches'], 'incoming' => $s['incoming']],
                                'audit' => (function () use ($db, $r) {
                    $filters = $r->validate([
                        'q' => 'nullable|string|max:120',
                        'year' => 'nullable|integer|between:2000,2100',
                        'month' => 'nullable|integer|between:1,12',
                    ]);

                    return $db->logs(
                        (string) ($filters['q'] ?? ''),
                        isset($filters['year']) ? (int) $filters['year'] : null,
                        isset($filters['month']) ? (int) $filters['month'] : null,
                    );
                })(),'orders' => $s['orders'],'order' => $s['orders'][$id],
                'mission' => $db->plan($mission),'suppliers' => $s['suppliers'],'menu' => $s['menu'],
            }])->header('Cache-Control', 'no-store');
        }
        if ($action === 'decision') {
            $r->validate(['decision' => 'required|in:APPROVE,REJECT,REVISE']);
            $action = strtolower($r->decision);
            if ($action === 'revise') {
                $r->mergeIfMissing(array_intersect_key($s['plan'], array_flip(['goal', 'budget', 'days'])));
            }
        }
        if ($r->route('supplier') !== null) {
            $r->merge(['id' => (int) $r->route('supplier')]);
        }
        if ($r->route('catalog')) {
            $c = $db->table('catalog_items')->where('id', $r->route('catalog'))->first();
            abort_unless($c, 404);
            $r->merge(['id' => $c->supplier, 'item' => $c->item]);
            $r->mergeIfMissing(['min' => $c->minimum, 'price' => $c->price, 'pack' => $c->pack]);
        }
        if (in_array($action, ['approve', 'reject', 'revise', 'sale', 'simulate', 'receive', 'retryMessage']) && ! $r->header('Idempotency-Key')) {
            abort(422, 'Idempotency-Key wajib diisi.');
        }
        if ($action === 'receive' && $r->has('lines')) {
            $r->validate(['lines' => 'required|array|min:1', 'lines.*.poLineId' => 'required|integer|distinct', 'lines.*.quantity' => 'required|integer|min:1', 'lines.*.expiresOn' => 'required|date_format:Y-m-d']);
            $orderLines = $s['orders'][$id]['lines'];
            $expiries = array_fill(0, count($orderLines), null);
            $amounts = array_fill(0, count($orderLines), 0);
            foreach ($r->input('lines') as $line) {
                $index = array_search((int) $line['poLineId'], array_column($orderLines, 'lineId'), true);
                abort_if($index === false, 404);
                $amounts[$index] = $line['quantity'] / $orderLines[$index]['scale'];
                $expiries[$index] = $line['expiresOn'];
            }
            $r->merge(['amounts' => $amounts, 'expiries' => $expiries, 'expiry' => $r->input('lines.0.expiresOn')]);
        }
        $r->merge(['action' => $action, 'mission' => $mission]);

        return $this->update($r);
    }
}
