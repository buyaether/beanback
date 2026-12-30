<?php

// Standalone test, run only after migrations in a dedicated PostgreSQL test DB.
use App\Domain\Operations;
use App\Domain\Shop;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Process\Process;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (! $app->environment('testing') || DB::getDriverName() !== 'pgsql' || DB::selectOne('select current_database() as db')->db !== 'beanback_test') {
    throw new RuntimeException('Requires isolated PostgreSQL database beanback_test');
}

if (isset($argv[1])) {
    [, $action,$id,$version,$start] = $argv;
    $shop = new Shop($id);
    while (microtime(true) < (float) $start) {
        usleep(5000);
    }
    try {
        $r = Request::create('/demo', 'POST', ['action' => $action, 'version' => $version, 'cart' => [1]]);
        $result = (new Operations($shop))->execute($r);
        echo Shop::json($result['orders']);
    } catch (ValidationException $e) {
        echo 'conflict';
    }
    exit;
}
foreach (['sale', 'approve'] as $action) {
    $shop = new Shop(Shop::uuid());
    $version = Shop::uuid();
    DB::table('workspaces')->insert(['id' => $shop->id, 'owner' => Shop::uuid(), 'version' => $version]);
    try {
        $shop->seed();
        if ($action === 'sale') {
            $shop->table('inventory_batches')->where('item', 0)->update(['remaining' => 250]);
        }
        $start = microtime(true) + 2;
        $workers = [];
        for ($i = 0; $i < 2; $i++) {
            $worker = new Process([PHP_BINARY, '-d', 'extension=pdo_pgsql', __FILE__, $action, $shop->id, $version, (string) $start]);
            $worker->start();
            $workers[] = $worker;
        }
        $responses = [];
        foreach ($workers as $worker) {
            if ($worker->wait() !== 0) {
                throw new RuntimeException('Concurrent worker failed: '.$worker->getErrorOutput());
            }
            $responses[] = trim($worker->getOutput());
        }
        sort($responses);
        if ($action === 'sale') {
            if ($responses !== ['[]', 'conflict'] || $shop->table('inventory_batches')->where('item', 0)->value('remaining') !== 0 || $shop->table('pos_sales')->where('historical', false)->count() !== 1) {
                throw new RuntimeException('Last portion sold incorrectly.');
            }
        } else {
            if ($responses[0] !== $responses[1] || count(json_decode($responses[0], true)) !== 3 || $shop->table('purchase_orders')->count() !== 3 || $shop->table('outbox')->count() !== 3) {
                throw new RuntimeException('Duplicate purchase orders.');
            }
        }
        echo "PostgreSQL $action concurrency OK\n";
    } finally {
        $shop->workspace()->delete();
    }
}
