<?php

namespace Tests\Feature;

use App\Domain\Planner;
use App\Domain\Shop;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WorkflowTest extends TestCase
{
    use RefreshDatabase;

    private Shop $db;

    protected function setUp(): void
    {
        parent::setUp();
        config(['beanback.weather' => 'fixture', 'beanback.gemini.key' => null, 'beanback.fail_message' => false]);
        Http::preventStrayRequests();
        $this->withoutVite()->get('/command-center')->assertOk();
        $this->withCredentials()->withCookie(config('session.cookie'), session()->getId());
        $this->db = Shop::active();
    }

    private function send(string $url, array $payload = [], ?string $key = null)
    {
        return $this->postJson('/api/'.$url, $payload + ['version' => $this->db->workspace()->value('version')], ['Idempotency-Key' => $key ?? Shop::uuid()]);
    }

    public function test_revision_keeps_forecast_and_blocks_uncovered_quantity(): void
    {
        $id = $this->db->plan()['id'];
        $next = $this->send("missions/$id/decision", ['decision'=>'REVISE','note'=>'Kurangi Butter Croissant menjadi 18 pcs.'])->assertOk()->json('mission');
        for ($i=0; $i<6; $i++) {
            $this->send("missions/$next/step")->assertOk();
        }
        $plan = $this->db->plan();
        $this->assertSame(18, $plan['targets'][3]);
        $this->assertSame(18, collect($plan['groups'])->pluck('lines')->flatten(1)->firstWhere('i',3)['qty']);
        $this->assertGreaterThan(18,$plan['needs'][3]['qty']);
        $this->assertSame('blocked',$plan['status']);
        $this->send("missions/$next/decision",['decision'=>'APPROVE'])->assertUnprocessable();
    }

    public function test_supplier_preference_obeys_moq_and_zero_excludes_item(): void
    {
        $id = $this->db->plan()['id'];
        $next = $this->send("missions/$id/decision", [
            'decision'=>'REVISE', 'note'=>'Pilih pemasok grosir', 'preferred'=>[0], 'targets'=>[null,0],
        ])->assertOk()->json('mission');
        for ($i=0; $i<6; $i++) {
            $this->send("missions/$next/step")->assertOk();
        }
        $plan = $this->db->plan();
        $lines = collect($plan['groups'])->pluck('lines')->flatten(1);
        $this->assertSame(24,$lines->firstWhere('i',0)['qty']);
        $this->assertNull($lines->firstWhere('i',1));
        $this->assertSame('blocked',$plan['status']);
    }

    public function test_preview_does_not_consume_stock(): void
    {
        $cart=[1,0,0,0,0,0,0,0];
        $this->getJson('/api/sales/preview?'.http_build_query(compact('cart')))->assertOk()->assertJsonPath('lines.0.take',250)->assertJsonPath('lines.0.code','FM-04');
        $this->assertSame(6000,$this->db->table('inventory_batches')->where('code','FM-04')->value('remaining'));
        $this->send('sales', compact('cart'))->assertOk();
        $this->assertSame(5750,$this->db->table('inventory_batches')->where('code','FM-04')->value('remaining'));
    }

    public function test_receipt_dates_origin_and_note(): void
    {
        $po = $this->send('missions/'.$this->db->plan()['id'].'/decision', ['decision'=>'APPROVE'])->assertOk()->json('orders.0');
        $dates=['2031-01-03','2031-02-04'];
        $this->send("orders/$po/receipts",['amounts'=>[1,2],'expiries'=>[$dates[0],null]])->assertUnprocessable();
        $this->assertSame(0,$this->db->table('receipts')->count());
        $this->send("orders/$po/receipts",['amounts'=>[1,2],'expiries'=>$dates,'condition_note'=>'Segel utuh'])->assertOk();
        $this->assertSame($dates,$this->db->table('inventory_batches')->where('origin','Dairy Lokal B')->orderBy('id')->pluck('expiry')->all());
        $this->assertSame(['Segel utuh'],$this->db->orders()[0]['notes']);
    }

    private function mission(int $budget = 2500000): array
    {
        $id = $this->send('missions', ['goal' => 'Stok aman', 'days' => 4, 'budget' => $budget])->assertOk()->json('mission');
        for ($i = 0; $i < 6; $i++) {
            if ($this->db->plan()['status'] !== 'running') {
                break;
            }
            $this->send("missions/$id/step")->assertStatus($this->db->plan()['status'] === 'failed' ? 503 : 200);
        }

        return $this->db->plan();
    }

    public function test_weather_failure_replans_with_no_correction(): void
    {
        config(['beanback.weather' => 'live']);
        Http::fake(['api.open-meteo.com/*' => Http::response([], 503)]);
        $p = $this->mission();
        $this->assertSame('Tidak tersedia', $p['weather']['source']);
        $this->assertEquals(12, $p['needs'][0]['qty']);
        $this->assertCount(6, $p['trace']);
        Http::assertSentCount(1);
    }

    public function test_gemini_probe_requires_key_and_checks_tool(): void
    {
        Http::fake(['generativelanguage.googleapis.com/*' => Http::sequence()
            ->push([], 429)
            ->push(['candidates' => [['content' => ['parts' => [['functionCall' => ['name' => 'evaluate_moq_and_waste']]]]]]])]);
        $this->artisan('beanback:test-gemini')->assertFailed();
        Http::assertNothingSent();
        config(['beanback.gemini.key' => 'test', 'beanback.gemini.model' => 'test']);
        $this->artisan('beanback:test-gemini')->assertFailed();
        $this->artisan('beanback:test-gemini')->expectsOutputToContain('evaluate_moq_and_waste')->assertSuccessful();
        Http::assertSentCount(2);
        $this->assertDatabaseCount('purchase_orders', 0);
    }

    public function test_tool_failure_retry_and_restrictions(): void
    {
        config(['beanback.gemini.key' => 'test', 'beanback.gemini.model' => 'test']);
        Http::fake(['generativelanguage.googleapis.com/*' => Http::sequence()->push([], 503)->push(['candidates' => [['content' => ['parts' => [['functionCall' => ['name' => 'replan_suppliers', 'args' => ['excluded' => [1]]]]]]]]])]);
        $p = $this->mission();
        $id = $p['id'];
        $this->assertSame('failed', $p['status']);
        $this->send("missions/$id/decision", ['decision' => 'APPROVE'])->assertUnprocessable();
        $this->send("missions/$id/retry")->assertOk();
        $this->send("missions/$id/step")->assertOk();
        $this->send("missions/$id/step")->assertOk();
        $p = $this->db->plan();
        $this->assertSame('blocked', $p['status']);
        $this->assertCount(7, $p['trace']);
        $this->assertNotContains('Dairy Lokal B', array_column($p['groups'], 'name'));
        $this->assertDatabaseCount('purchase_orders', 0);
    }

    public function test_reset_audit_and_versioned_approval(): void
    {
        config(['beanback.fail_message' => true]);
        $p = $this->db->plan();
        $id = $p['id'];
        $this->get("/missions/$id/draft/0/pdf")->assertOk();
        $this->assertDatabaseCount('purchase_orders', 0);
        $this->send('commit_purchase_order')->assertNotFound();
        $this->send('send_supplier_webhook')->assertNotFound();
        $url = "missions/$id/decision";
        $payload = ['decision' => 'APPROVE', 'version' => $this->db->state()['version']];
        $approved = $this->send($url, $payload, 'confirm')->assertOk()->json('orders');
        $this->assertSame($approved, $this->send($url, $payload, 'confirm')->assertOk()->json('orders'));
        $this->send($url, ['decision' => 'REJECT'], 'confirm')->assertConflict();
        $this->assertDatabaseCount('outbox', 3);
        $po = $approved[0];
        $this->send("orders/$po/retry-message")->assertOk();
        $this->assertDatabaseHas('outbox', ['po' => $po, 'attempts' => 2, 'status' => 'SIMULATED']);
        $this->send("orders/$po/receipts", ['amounts' => [12, 6], 'expiry' => '2031-02-01'])->assertOk();
        $this->assertDatabaseHas('incoming_batches', ['po' => $po, 'item' => 0, 'received' => 12000]);
        $this->assertStringContainsString('PO-001', $this->get('/api/audit.csv')->streamedContent());
        $this->send('demo/reset')->assertOk();
        $this->get("/orders/$po/pdf")->assertNotFound();
        $this->assertDatabaseCount('purchase_orders', 0);
        $this->assertDatabaseCount('workspaces', 1);
    }

    public function test_inventory_fifo_and_historical_forecast(): void
    {
        $this->send('batches', ['item' => 0, 'qty' => 3, 'expiry' => '2031-01-01'])->assertOk();
        $this->db->table('inventory_batches')->where('code', 'FM-04')->update(['remaining' => 1000]);
        $this->send('sales', ['cart' => [6]])->assertOk();
        $this->assertSame([0, 2500], $this->db->table('inventory_batches')->where('item', 0)->orderBy('id')->pluck('remaining')->all());
        $this->send('ingredients', ['name' => 'Kakao', 'unit' => 'kg', 'minimum' => 200, 'warning' => 2, 'lifetime' => 10])->assertOk();
        $this->send('batches', ['item' => 5, 'qty' => 0.25, 'roast' => Shop::day()->toDateString()])->assertOk();
        $this->assertDatabaseHas('inventory_batches', ['item' => 5, 'remaining' => 250, 'expiry' => Shop::day()->addDays(10)->toDateString()]);
        $this->send('sales/simulate')->assertOk();
        $this->assertSame(11, $this->db->table('pos_sales')->where('historical', false)->count());
        $s = $this->db->state();
        $p = $s['plan'];
        $s['incoming'] = [[0, 2000, Shop::day()->addDays(3)->toDateString()]];
        $s['batches'] = [[0, 20000, 'milk', Shop::day()->toDateString()]];
        $result = Planner::forecast($p, $s);
        $this->assertEquals([20, 2, 5.5, 2, 14.5], $result['analysis'][0]);
        $this->assertSame(2, $result['needs'][0]['deadline']);
    }

    public function test_catalog_revision_and_refusal(): void
    {
        $id = $this->db->plan()['id'];
        $this->send("missions/$id/decision", ['decision' => 'REVISE', 'note' => 'Ubah anggaran'])->assertOk();
        $this->assertSame('Ubah anggaran', $this->db->plan()['note']);
        $this->send("missions/$id/decision", ['decision' => 'APPROVE'])->assertConflict();
        $this->send('suppliers', ['name' => 'Susu X', 'category' => 'Susu', 'lead' => 1, 'city' => 'Bogor', 'shipping' => 5000])->assertOk();
        $this->send('suppliers/4/items', ['item' => 0, 'min' => 1, 'pack' => 1, 'price' => 20000])->assertOk();
        $p = $this->mission();
        $this->assertSame('Susu X', $p['groups'][0]['name']);
        $this->send('missions/'.$p['id'].'/decision', ['decision' => 'REJECT'])->assertOk();
        $this->assertDatabaseCount('purchase_orders', 0);
        $this->assertSame('rejected', $this->db->plan()['status']);
    }

    public function test_demo_and_partial_arrivals_do_not_double_count(): void
    {
        $this->send('sales/simulate')->assertOk();
        $p = $this->mission();
        $this->assertSame(2006000, $p['total']);
        $po = $this->send('missions/'.$p['id'].'/decision', ['decision' => 'APPROVE'])->assertOk()->json('orders.0');
        $line = $this->db->orders()[0]['lines'][0];
        $this->send("orders/$po/receipts", ['lines' => [['poLineId' => $line['lineId'], 'quantity' => 12500, 'expiresOn' => '2031-01-01']]])->assertOk();
        $this->assertDatabaseHas('inventory_batches', ['remaining' => 12500]);
        $this->assertDatabaseHas('incoming_batches', ['po' => $po, 'received' => 12500, 'ordered' => 14000]);
        $again = $this->mission();
        $this->assertSame('empty', $again['status']);
        $this->assertSame(0, $again['total']);
    }

    public function test_session_isolation_and_expired_batch(): void
    {
        $this->send('batches', ['item' => 0, 'qty' => 10, 'expiry' => '2020-01-01'])->assertOk();
        $this->send('sales', ['cart' => [25]])->assertUnprocessable();
        $id = $this->db->plan()['id'];
        $old = $this->db->state()['version'];
        $this->withCookie(config('session.cookie'), str_repeat('a', 40));
        $this->get('/command-center')->assertOk();
        $this->getJson('/api/missions/'.$id)->assertNotFound();
        $this->getJson('/api/audit')->assertJsonCount(0, 'data');
        $this->send('demo/reset', ['version' => Shop::active()->state()['version']])->assertOk();
        $this->assertSame($old, $this->db->state()['version']);
        $this->assertCount(6, $this->db->state()['batches']);
    }

    public function test_late_supplier_blocks_and_live_weather_is_labelled(): void
    {
        $this->db->table('suppliers')->where('slot', 1)->update(['lead' => 9]);
        config(['beanback.weather' => 'live']);
        Http::fake(['api.open-meteo.com/*' => Http::response(['current' => ['temperature_2m' => 25], 'daily' => ['time' => [Shop::day()->toDateString()], 'precipitation_sum' => [2, 1, 1, 1]]])]);
        $p = $this->mission();
        $this->assertSame('Open-Meteo', $p['weather']['source']);
        $this->assertSame('blocked', $p['status']);
        $this->assertNotEmpty($p['replans']);
        $this->assertLessThanOrEqual(2, count($p['replans']));
        $this->assertNotContains('Dairy Lokal B', array_column($p['groups'], 'name'));
    }

    public function test_stale_mission_and_idempotency_conflicts(): void
    {
        $p = $this->db->plan();
        $key = Shop::uuid();
        $payload = ['version' => $this->db->state()['version'], 'cart' => [1]];
        $this->send('sales', $payload, $key)->assertOk();
        $this->send('sales', $payload, $key)->assertOk();
        $this->assertSame(1, $this->db->table('pos_sales')->where('historical', false)->count());
        $this->send('missions/'.$p['id'].'/decision', ['decision' => 'APPROVE', 'version' => $payload['version']])->assertConflict();
        $this->assertDatabaseCount('purchase_orders', 0);
        $id = $this->send('missions', ['goal' => 'Coba', 'days' => 2, 'budget' => 500000])->assertOk()->json('mission');
        $this->send('demo/reset')->assertOk();
        $this->send('missions/'.$id.'/step')->assertNotFound();
        $this->assertDatabaseCount('agent_runs', 1);
    }

    public function test_failure_inside_purchase_rolls_back_all_writes(): void
    {
        $plan = $this->db->plan();
        $this->db->add('purchase_orders', ['uuid' => Shop::uuid(), 'mission' => $plan['id'], 'supplier' => 2, 'code' => 'test', 'snapshot' => Shop::json(['lines' => []]), 'created_at' => now()]);
        $this->withoutExceptionHandling();
        try {
            $this->send('missions/'.$plan['id'].'/decision',['decision' => 'APPROVE']);
            $this->fail('Unique order constraint should fail.');
        } catch (QueryException) {
            $this->assertDatabaseCount('approvals',0);
            $this->assertDatabaseCount('purchase_orders',1);
            $this->assertDatabaseCount('outbox',0);
            $this->assertDatabaseCount('incoming_batches',1);
        }
    }
}
