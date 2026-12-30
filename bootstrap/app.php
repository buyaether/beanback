<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [Inertia\Middleware::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (Throwable $error, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }
            $validation = $error instanceof ValidationException;
            $status = $validation ? 422 : ($error instanceof HttpExceptionInterface ? $error->getStatusCode() : 500);
            $message = match ($status) {
                404 => 'Data tidak ditemukan.',
                409 => 'Data atau versi permintaan telah berubah.',
                429 => 'Terlalu banyak permintaan. Coba lagi nanti.',
                422 => $validation ? $error->validator->errors()->first() : 'Permintaan tidak valid.',
                default => 'Permintaan tidak dapat diproses.',
            };

            return response()->json(['code' => 'HTTP_'.$status, 'message' => $message, 'fieldErrors' => $validation ? $error->errors() : [], 'requestId' => (string) Str::uuid()], $status, $status === 429 ? ['Retry-After' => '600'] : []);
        });
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
