<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

foreach (['/', '/inventory', '/suppliers', '/orders', '/pos'] as $path) {
    Route::get($path, fn () => Inertia::render('Workspace', ['path' => $path]));
}
