<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('menu_items', function (Blueprint $table) {
            $table->string('category')->default('Kopi');
            $table->integer('photo')->default(-1);
            $table->boolean('archived')->default(false);
        });
        DB::table('menu_items')->whereBetween('slot', [0, 7])->update(['photo' => DB::raw('slot')]);
        DB::table('menu_items')->whereIn('slot', [4, 5])->update(['category' => 'Pastry']);
        DB::table('menu_items')->whereIn('slot', [6, 7])->update(['category' => 'Paket Promo']);
    }

    public function down(): void
    {
        Schema::table('menu_items', fn (Blueprint $table) => $table->dropColumn(['category', 'photo', 'archived']));
    }
};
