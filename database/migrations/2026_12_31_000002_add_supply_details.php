<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('inventory_batches', fn (Blueprint $t) => $t->string('origin')->nullable());
        Schema::table('suppliers', function (Blueprint $t) {
            $t->string('contact')->nullable();
            $t->string('district')->nullable();
        });
        Schema::table('receipts', fn (Blueprint $t) => $t->text('condition_note')->nullable());
    }

    public function down(): void
    {
        Schema::table('inventory_batches', fn (Blueprint $t) => $t->dropColumn('origin'));
        Schema::table('suppliers', fn (Blueprint $t) => $t->dropColumn(['contact', 'district']));
        Schema::table('receipts', fn (Blueprint $t) => $t->dropColumn('condition_note'));
    }
};
