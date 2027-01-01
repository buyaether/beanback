<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Middleware;
use Tests\TestCase;

class PublicPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_store_mode_requires_login(): void
    {
        config(['beanback.demo' => false]);
        $this->withoutVite();
        $this->get('/')->assertSee('Masuk ke toko')->assertDontSee('Coba Demo');
        $this->get('/login')->assertDontSee('Coba Demo');
        foreach (['/command-center','/pos','/dashboard','/orders','/inventory','/suppliers','/audit.csv'] as $url) {
            $this->get($url)->assertRedirect('/login');
        }
        $this->getJson('/api/inventory')->assertUnauthorized();
        $this->postJson('/demo')->assertUnauthorized();
        $this->actingAs(\App\Models\User::factory()->create()->refresh());
        $this->get('/')->assertRedirect('/command-center');
        $this->get('/command-center')->assertOk();
        $this->postJson('/api/demo/session')->assertForbidden();
        foreach (['simulate', 'reset', 'catalogReset'] as $action) {
            $this->postJson('/demo', compact('action'))->assertForbidden();
        }
    }

    public function test_public_pages_load_without_login(): void
    {
        $this->withoutVite();

        $this->get('/')->assertOk()->assertSee('Coba Demo Tanpa Login');
        $this->get('/landing')->assertRedirect('/');

        foreach (['/command-center', '/inventory', '/suppliers', '/orders', '/pos'] as $path) {
            $this->get($path)->assertOk()->assertSee('BeanBack');
            $this->get($path, ['X-Inertia' => 'true', 'X-Inertia-Version' => (string) app(Middleware::class)->version(request())])
                ->assertOk()
                ->assertJsonPath('component', 'Workspace')
                ->assertJsonPath('props.path', $path);
        }
    }
}
