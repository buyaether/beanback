<?php

use App\Integrations\AgentTools;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('beanback:test-gemini', function () {
    if (blank(config('beanback.gemini.key'))) {
        $this->error('Isi GEMINI_API_KEY di .env lalu jalankan php artisan config:clear.');

        return 1;
    }

    $start = microtime(true);
    try {
        $choice = AgentTools::choose([
            'goal' => 'Bandingkan semua pemasok susu tanpa pengecualian.',
            'note' => '',
            'budget' => 300000,
            'needs' => [['name' => 'Susu', 'qty' => 14, 'unit' => 'L']],
            'candidates' => [[['id' => 1, 'name' => 'Pemasok simulasi', 'price' => 18000]]],
        ], false);
    } catch (Throwable) {
        $this->error('Gemini gagal merespons dengan alat yang valid. Periksa kunci, model, koneksi dan kuota.');

        return 1;
    }

    if ($choice['source'] !== 'Gemini' || $choice['tool'] !== 'evaluate_moq_and_waste') {
        $this->error('Gemini tidak memilih alat evaluasi yang diharapkan. Ulangi pengujian.');

        return 1;
    }

    $this->info(sprintf('Gemini %s memilih %s dalam %d ms.', config('beanback.gemini.model'), $choice['tool'], round((microtime(true) - $start) * 1000)));

    return 0;
})->purpose('Uji Gemini dengan satu permintaan sintetis tanpa membuat misi atau PO');

Artisan::command('beanback:owner', function () {
    $input = [
        'name' => trim((string) $this->ask('Nama pemilik')),
        'email' => strtolower(trim((string) $this->ask('Email'))),
        'password' => $this->secret('Kata sandi (10–72 karakter)'),
        'password_confirmation' => $this->secret('Konfirmasi kata sandi'),
    ];
    $validator = validator($input, [
        'name' => 'required|string|max:80',
        'email' => 'required|email|max:180|unique:users',
        'password' => 'required|string|confirmed|min:10|max:72',
    ]);
    if ($validator->fails()) {
        $this->error('Periksa nama, email unik dan konfirmasi kata sandi. Coba lagi.');
        return 1;
    }

    App\Models\User::create($validator->validated());
    $this->info('Akun Owner dibuat. Masuk melalui /login.');
})->purpose('Buat Owner untuk toko baru');
