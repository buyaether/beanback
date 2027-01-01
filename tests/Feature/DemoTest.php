<?php

namespace Tests\Feature;

use App\Domain\Shop;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class DemoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['beanback.gemini.key' => null, 'beanback.weather' => 'fixture']);
        Http::preventStrayRequests();
        $this->withoutVite()->get('/command-center')->assertOk();
        $this->withCredentials()->withCookie(config('session.cookie'), session()->getId());
    }

    public function test_actor_snapshot_for_batches_and_menus(): void
    {
        $owner = \App\Models\User::factory()->create(['name'=>'Rani']);
        $this->actingAs($owner->refresh());
        $this->get('/command-center')->assertOk();
        $this->sendDemo('batch', ['item'=>0, 'qty'=>2, 'expiry'=>Shop::day()->addDays(4)->toDateString(), 'actor'=>'Palsu'])->assertRedirect();
        $this->sendDemo('createMenu', ['name'=>'Susu Uji', 'category'=>'Non-Kopi', 'price'=>15000, 'photo'=>-1, 'recipe'=>[200,0,0,0,0]])->assertRedirect();
        $owner->update(['name'=>'Baru']);
        $rows = Shop::active()->logs('Rani');
        $this->assertCount(2, $rows);
        $this->assertStringContainsString('Susu Uji', $rows[0][1]);
        $this->assertStringContainsString('BB-', $rows[1][1]);
        $this->assertStringContainsString('Rani (Owner)', $rows[1][4]);
        $this->assertStringContainsString('Rani (Owner)', $this->get('/audit.csv?q=Rani')->streamedContent());
        $this->actingAs(\App\Models\User::factory()->create()->refresh());
        $this->get('/command-center')->assertOk();
        $this->assertSame([], Shop::active()->logs('Rani'));
    }

    public function test_chat_handles_provider_failure(): void
    {
        $this->get('/chat')->assertOk();
        $this->postJson('/api/chat', ['question' => ' '])->assertUnprocessable();
        $this->postJson('/api/chat', ['question' => 'stok'])->assertOk()->assertJsonPath('source', 'Simulasi lokal');
        config(['beanback.gemini.key' => 'fixture']);
        Http::fakeSequence()->push(['candidates' => [['content' => ['parts' => [['text' => 'Jawaban uji']]]]]])->pushStatus(503);
        $this->postJson('/api/chat', ['question' => 'stok'])->assertOk()->assertJsonPath('answer', 'Jawaban uji');
        $this->postJson('/api/chat', ['question' => 'lagi'])->assertStatus(503);
    }

    public function test_batch_correction_and_removal_keep_history(): void
    {
        $id = $this->value('batches.0.5');
        $expiry = Shop::day()->addDays(8)->toDateString();
        $this->get("/inventory/$id/edit")->assertOk();
        $this->sendDemo('editBatch', ['id'=>$id, 'qty'=>-1, 'expiry'=>$expiry])->assertUnprocessable();
        $this->sendDemo('editBatch', ['id'=>$id, 'qty'=>1.234, 'expiry'=>$expiry])->assertRedirect('/inventory');
        $this->assertSame(1234, $this->value('batches.0.1'));
        $this->assertSame($expiry, $this->value('batches.0.3'));
        $this->assertSame('stale', $this->value('plan.status'));
        $this->sendDemo('deleteBatch', ['id'=>$id])->assertRedirect('/inventory');
        $this->assertNotContains($id, array_column($this->value('batches'), 5));
        $this->assertSame(0, Shop::active()->table('inventory_batches')->where('id', $id)->value('remaining'));
        $this->assertSame(-1234, Shop::active()->table('stock_movements')->where('reference','batch-delete')->value('delta'));
        $this->get("/inventory/$id/edit")->assertNotFound();
        $this->sendDemo('deleteBatch', ['id'=>$id])->assertNotFound();
    }

    public function test_menu_recipes_and_history_survive_catalog_changes(): void
    {
        $fields = ['name'=>'Susu Dingin', 'category'=>'Non-Kopi', 'price'=>15000, 'photo'=>-1, 'recipe'=>[200,0,0,0,0]];
        $this->sendDemo('createMenu', ['recipe'=>[0,0,0,0,0]] + $fields)->assertUnprocessable();
        $this->sendDemo('createMenu', $fields)->assertRedirect('/pos/menu');
        $this->sendDemo('createMenu', $fields)->assertUnprocessable();
        $id = $this->value('menu.8.5');
        $this->get("/pos/menu/$id/edit")->assertOk();
        $cart = [0,0,0,0,0,0,0,0,2];
        $this->getJson('/api/sales/preview?'.http_build_query(compact('cart')))->assertOk()->assertJsonPath('lines.0.take', 400);
        $this->sendDemo('sale', compact('cart'))->assertRedirect();
        $this->assertSame(5600, $this->value('batches.0.1'));
        $this->sendDemo('editMenu', ['id'=>$id,'price'=>17000,'recipe'=>[0,125,0,0,0]] + $fields)->assertRedirect('/pos/menu');
        $this->sendDemo('deleteMenu', ['id'=>$this->value('menu.0.5')])->assertRedirect('/pos/menu');
        $this->sendDemo('sale', ['cart'=>[0,0,0,0,0,0,0,1]])->assertRedirect();
        $this->assertSame(1875, $this->value('batches.1.1'));
        $this->sendDemo('deleteMenu', compact('id'))->assertRedirect('/pos/menu');
        $this->get("/pos/menu/$id/edit")->assertNotFound();
        $this->assertSame([15000,17000], Shop::active()->table('sale_lines')->where('menu',8)->orderBy('id')->pluck('price')->all());
        $this->sendDemo('sale', compact('cart'))->assertUnprocessable();
        $this->assertSame('stale', $this->value('plan.status'));
    }

    private function value(string $key)
    {
        return data_get(Shop::active()->state(), $key);
    }

    private function sendDemo(string $action, array $data = [])
    {
        return $this->postJson('/demo', $data + ['action' => $action, 'version' => $this->value('version')]);
    }

    public function test_approval_and_receipt_are_not_replayed(): void
    {
        $version = $this->value('version');
        $this->assertSame(2006000, $this->value('plan.total'));
        $this->assertSame(178000, $this->value('plan.comparison.saving'));
        $this->assertSame(10, $this->value('plan.comparison.extra'));
        $this->assertSame(210000, $this->value('plan.comparison.value'));
        $this->assertSame(14, $this->value('plan.groups.0.lines.0.qty'));
        $this->sendDemo('approve')->assertRedirect();
        $this->sendDemo('approve', compact('version'))->assertRedirect();
        $this->assertCount(3, $this->value('orders'));
        $this->assertCount(5, $this->value('batches'));
        $receipt = ['id' => 0, 'expiry' => today()->addDays(5)->toDateString(), 'amounts' => [12, 6], 'version' => $this->value('version')];
        $this->sendDemo('receive', $receipt)->assertRedirect();
        $this->sendDemo('receive', $receipt)->assertUnprocessable();
        $this->assertSame(12000, $this->value('batches.5.1'));
        $this->sendDemo('receive', ['amounts' => [2, 0], 'id' => 0, 'expiry' => $receipt['expiry']])->assertRedirect();
        $this->assertSame(14, $this->value('orders.0.lines.0.received'));
        $this->assertSame(2000, $this->value('batches.7.1'));
    }

    public function test_changed_stock_and_over_budget_block_approval(): void
    {
        $this->sendDemo('plan', ['goal' => 'Beli susu', 'days' => 4, 'budget' => 2000000])->assertRedirect();
        for ($step = 0; $step < 6; $step++) {
            $this->sendDemo('step')->assertRedirect();
        }
        $this->assertSame('blocked', $this->value('plan.status'));
        $this->sendDemo('approve')->assertUnprocessable();
        $this->sendDemo('sale', ['cart' => [1]])->assertRedirect();
        $this->assertSame('stale', $this->value('plan.status'));
        $this->sendDemo('approve')->assertUnprocessable();
        $this->assertEmpty($this->value('orders'));
    }

    public function test_insufficient_stock_preserves_all_batches(): void
    {
        $before = $this->value('batches');
        $this->sendDemo('sale', ['cart' => [1, 50]])->assertUnprocessable();
        $this->assertSame($before, $this->value('batches'));
    }
}
