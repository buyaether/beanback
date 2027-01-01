<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Middleware;
use Tests\TestCase;

class PublicPagesTest extends TestCase
{
    use RefreshDatabase;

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
