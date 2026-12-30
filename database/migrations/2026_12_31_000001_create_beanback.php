<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workspaces', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('owner', 64)->unique();
            $t->uuid('version');
            $t->timestamps();
        });
        Schema::create('ingredients', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->integer('slot');
            $t->string('name');
            $t->string('unit');
            $t->integer('minimum');
            $t->integer('warning');
            $t->integer('lifetime');
            $t->unique(['workspace_id', 'slot']);
        });
        Schema::create('inventory_batches', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->integer('item');
            $t->string('code');
            $t->integer('remaining');
            $t->dateTime('received_at');
            $t->date('expiry');
            $t->date('roast')->nullable();
            $t->unique(['workspace_id', 'code']);
            $t->index(['workspace_id', 'item', 'received_at', 'id']);
        });
        Schema::create('suppliers', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->integer('slot');
            $t->string('name');
            $t->string('city');
            $t->string('category');
            $t->integer('lead');
            $t->integer('shipping');
            $t->boolean('available');
            $t->unique(['workspace_id', 'slot']);
        });
        Schema::create('catalog_items', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->integer('supplier');
            $t->integer('item');
            $t->integer('price');
            $t->integer('minimum');
            $t->integer('pack');
            $t->unique(['workspace_id', 'supplier', 'item']);
        });
        Schema::create('menu_items', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->integer('slot');
            $t->string('name');
            $t->integer('price');
            $t->integer('rain');
            $t->unique(['workspace_id', 'slot']);
        });
        Schema::create('recipes', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->integer('menu');
            $t->integer('item');
            $t->integer('quantity');
            $t->unique(['workspace_id', 'menu', 'item']);
        });
        Schema::create('pos_sales', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->dateTime('sold_at');
            $t->bigInteger('total');
            $t->boolean('historical');
            $t->index(['workspace_id', 'sold_at']);
        });
        Schema::create('sale_lines', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->bigInteger('sale_id');
            $t->integer('menu');
            $t->integer('quantity');
            $t->integer('price');
            $t->foreign('sale_id')->references('id')->on('pos_sales')->cascadeOnDelete();
        });
        Schema::create('stock_movements', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->bigInteger('batch_id');
            $t->integer('delta');
            $t->string('reference');
            $t->foreign('batch_id')->references('id')->on('inventory_batches')->cascadeOnDelete();
        });
        Schema::create('agent_runs', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->uuid('uuid');
            $t->string('status');
            $t->json('snapshot');
            $t->dateTime('created_at');
            $t->unique(['workspace_id', 'uuid']);
        });
        Schema::create('tool_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->uuid('mission');
            $t->integer('step');
            $t->string('tool');
            $t->json('result');
            $t->dateTime('created_at');
            $t->index(['workspace_id', 'mission']);
        });
        Schema::create('approvals', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->uuid('mission');
            $t->string('decision');
            $t->uuid('version');
            $t->dateTime('decided_at');
            $t->unique(['workspace_id', 'mission']);
        });
        Schema::create('purchase_orders', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->uuid('uuid');
            $t->uuid('mission');
            $t->integer('supplier');
            $t->string('code');
            $t->json('snapshot');
            $t->dateTime('created_at');
            $t->unique(['workspace_id', 'mission', 'supplier']);
            $t->unique('uuid');
        });
        Schema::create('incoming_batches', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->uuid('po');
            $t->integer('line');
            $t->integer('item');
            $t->integer('ordered');
            $t->integer('received');
            $t->date('eta');
            $t->unique(['workspace_id', 'po', 'line']);
        });
        Schema::create('receipts', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->uuid('po');
            $t->string('request_key');
            $t->dateTime('received_at');
            $t->unique(['workspace_id', 'request_key']);
        });
        Schema::create('receipt_lines', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->bigInteger('receipt_id');
            $t->integer('line');
            $t->integer('quantity');
            $t->bigInteger('batch_id');
            $t->foreign('receipt_id')->references('id')->on('receipts')->cascadeOnDelete();
            $t->foreign('batch_id')->references('id')->on('inventory_batches')->cascadeOnDelete();
        });
        Schema::create('outbox', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->uuid('po');
            $t->string('status');
            $t->integer('attempts');
            $t->unique(['workspace_id', 'po']);
        });
        Schema::create('audit_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->uuid('mission')->nullable();
            $t->uuid('po')->nullable();
            $t->text('event');
            $t->dateTime('created_at');
        });
        Schema::create('request_keys', function (Blueprint $t) {
            $t->id();
            $t->foreignUuid('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $t->index('workspace_id');
            $t->string('request_key');
            $t->string('fingerprint');
            $t->json('result');
            $t->unique(['workspace_id', 'request_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('request_keys');
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('outbox');
        Schema::dropIfExists('receipt_lines');
        Schema::dropIfExists('receipts');
        Schema::dropIfExists('incoming_batches');
        Schema::dropIfExists('purchase_orders');
        Schema::dropIfExists('approvals');
        Schema::dropIfExists('tool_logs');
        Schema::dropIfExists('agent_runs');
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('sale_lines');
        Schema::dropIfExists('pos_sales');
        Schema::dropIfExists('recipes');
        Schema::dropIfExists('menu_items');
        Schema::dropIfExists('catalog_items');
        Schema::dropIfExists('suppliers');
        Schema::dropIfExists('inventory_batches');
        Schema::dropIfExists('ingredients');
        Schema::dropIfExists('workspaces');
    }
};
