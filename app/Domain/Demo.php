<?php

namespace App\Domain;

use Illuminate\Validation\ValidationException;

// Synthetic seed data. Recipe quantities are in mL, g and pieces.
class Demo
{
    public const ITEMS = ['Fresh Milk', 'Oat Milk', 'Espresso Beans', 'Butter Croissant', 'Pain au Chocolat'];

    public const MENU = [
        ['Caffè Latte', 30000, [250, 0, 18]],
        ['Oat Latte', 36000, [0, 250, 18]],
        ['Americano', 24000, [0, 0, 16]],
        ['Cappuccino', 28000, [150, 0, 18]],
        ['Butter Croissant', 26000, [0, 0, 0, 1]],
        ['Pain au Chocolat', 29000, [0, 0, 0, 0, 1]],
        ['Paket Pagi Hujan', 49000, [250, 0, 18, 1]],
        ['Paket Sore Hangat', 53000, [0, 250, 18, 0, 1]],
    ];

    public static function suppliers(): array
    {
        return [
            ['Dairy Grosir A', 'Bogor', 1, 25000, [[0, 21000, 24, 1]], true],
            ['Dairy Lokal B', 'Bogor', 1, 15000, [[0, 24000, 6, 1], [1, 43000, 2, 1]], true],
            ['Roastery Bogor C', 'Bogor', 1, 15000, [[2, 230000, 1, 1]], true],
            ['Artisan Bakery D', 'Bogor', 1, 20000, [[3, 16000, 6, 2], [4, 18000, 4, 2]], true],
        ];
    }

    public static function check(bool $valid, string $message): void
    {
        if (! $valid) {
            throw ValidationException::withMessages(['demo' => $message]);
        }
    }
}
