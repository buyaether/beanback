<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->foreignId('owner_id')->nullable()->constrained('users');
            $t->string('role')->default('Owner');
            $t->string('store')->default('Kafe BeanBack');
            $t->boolean('enabled')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->dropConstrainedForeignId('owner_id');
            $t->dropColumn(['role', 'store', 'enabled']);
        });
    }
};
