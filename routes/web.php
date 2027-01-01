<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\DemoController;
use App\Http\StoreAccess;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    $user = request()->user();
    if ($user) {
        return redirect($user->role === 'Kasir' ? '/pos' : '/command-center');
    }

    return view('landing');
})->name('landing');
Route::redirect('/landing', '/');

Route::middleware('guest')->controller(AccountController::class)->group(function () {
    foreach (['login', 'forgot-password'] as $page) {
        Route::get('/'.$page, 'page')->name($page);
    }
    Route::get('/reset-password/{token}', 'page')->name('password.reset');
    Route::post('/login', 'login')->middleware('throttle:8,1');
    Route::post('/forgot-password', 'forgot')->middleware('throttle:4,1');
    Route::post('/reset-password', 'reset')->middleware('throttle:8,1');
});

Route::middleware(StoreAccess::class)->group(function () {
    Route::get('/dashboard', [AccountController::class, 'dashboard']);
    Route::middleware('auth')->controller(AccountController::class)->group(function () {
        foreach (['profile', 'settings', 'settings/store', 'team/create'] as $page) {
            Route::get('/'.$page, 'page')->name($page);
        }
        Route::get('/profile/photo', 'photo');
        Route::post('/profile', 'profile');
        Route::post('/settings', 'settings');
        Route::post('/team', 'member');
        Route::post('/team/{member}/toggle', 'toggle');
        Route::post('/logout', 'logout');
    });
    Route::post('/api/chat', App\Http\Controllers\ChatController::class)->middleware('throttle:10,1');
    foreach (['/command-center', '/chat', '/inventory', '/suppliers', '/orders', '/pos', '/pos/menu'] as $path) {
        Route::get($path, [DemoController::class, 'show'])->defaults('section', $path)->block();
    }

    $forms = [
        '/pos/menu/create' => ['/pos/menu', 'createMenu'],
        '/pos/menu/{menu}/edit' => ['/pos/menu', 'editMenu'],
        '/inventory/{batch}/edit' => ['/inventory', 'editBatch'],
        '/inventory/create' => ['/inventory', 'batch'],
        '/suppliers/create' => ['/suppliers', 'supplier'],
        '/suppliers/{supplier}/catalog/create' => ['/suppliers', 'catalog'],
        '/suppliers/{supplier}/catalog/{item}/edit' => ['/suppliers', 'edit'],
        '/orders/{order}/receipts/create' => ['/orders', 'receive'],
        '/missions/revise' => ['/command-center', 'revise'],
    ];

    foreach ($forms as $url => [$section, $form]) {
        Route::get($url, [DemoController::class, 'show'])
            ->defaults('section', $section)->defaults('form', $form)
            ->whereNumber(['supplier', 'item', 'batch', 'menu'])->whereUuid('order')->block();
    }

    Route::get('/api/sales/preview', [DemoController::class, 'preview']);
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

});
