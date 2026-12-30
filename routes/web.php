<?php

use App\Http\Controllers\DemoController;
use Illuminate\Support\Facades\Route;

foreach (['/', '/inventory', '/suppliers', '/orders', '/pos'] as $path) {
    Route::get($path, [DemoController::class, 'show'])->defaults('section', $path)->block();
}

$forms = [
    '/inventory/create' => ['/inventory', 'batch'],
    '/suppliers/create' => ['/suppliers', 'supplier'],
    '/suppliers/{supplier}/catalog/create' => ['/suppliers', 'catalog'],
    '/suppliers/{supplier}/catalog/{item}/edit' => ['/suppliers', 'edit'],
    '/orders/{order}/receipts/create' => ['/orders', 'receive'],
    '/missions/revise' => ['/', 'revise'],
];

foreach ($forms as $url => [$section, $form]) {
    Route::get($url, [DemoController::class, 'show'])
        ->defaults('section', $section)->defaults('form', $form)
        ->whereNumber(['supplier', 'item'])->whereUuid('order')->block();
}

Route::post('/demo', [DemoController::class, 'update'])->block();
Route::get('/orders/{id}/pdf', [DemoController::class, 'pdf'])->whereUuid('id');
Route::get('/audit.csv', [DemoController::class, 'csv']);
Route::get('/missions/{mission}/draft/{index}/pdf', [DemoController::class, 'draft'])->whereUuid('mission')->whereNumber('index');
Route::prefix('api')->group(function () {
    Route::get('orders/{id}/pdf', [DemoController::class, 'pdf'])->whereUuid('id');
    Route::get('audit.csv', [DemoController::class, 'csv']);
    foreach ([
        'GET inventory' => 'inventory', 'GET menu' => 'menu', 'GET suppliers' => 'suppliers', 'GET missions/{mission}' => 'mission', 'GET orders' => 'orders', 'GET orders/{order}' => 'order', 'GET audit' => 'audit',
        'POST demo/session' => 'session', 'POST demo/reset' => 'reset', 'POST ingredients' => 'ingredient', 'POST batches' => 'batch', 'POST suppliers' => 'supplier', 'PATCH suppliers/{supplier}' => 'toggle', 'POST suppliers/{supplier}/items' => 'catalog', 'PATCH catalog/{catalog}' => 'catalog', 'DELETE catalog/{catalog}' => 'delete', 'POST catalog/reset' => 'catalogReset', 'POST sales' => 'sale', 'POST sales/simulate' => 'simulate', 'POST missions' => 'plan', 'POST missions/{mission}/step' => 'step', 'POST missions/{mission}/retry' => 'retry', 'POST missions/{mission}/decision' => 'decision', 'POST orders/{order}/receipts' => 'receive', 'POST orders/{order}/retry-message' => 'retryMessage',
    ] as $endpoint => $action) {
        [$method,$uri] = explode(' ', $endpoint);
        Route::match([$method], $uri, [DemoController::class, 'api'])->defaults('operation', $action)->whereUuid(['mission', 'order'])->whereNumber(['supplier', 'catalog'])->block();
    }
});
