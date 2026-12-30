<?php

namespace Tests\Feature;

use Tests\TestCase;

class PublicPagesTest extends TestCase
{
    public function test_public_pages_load_without_login(): void
    {
        $this->withoutVite();

        foreach (['/', '/inventory', '/suppliers', '/orders', '/pos'] as $path) {
            $this->get($path)->assertOk()->assertSee('BeanBack');
            $this->get($path, ['X-Inertia' => 'true', 'X-Inertia-Version' => (string) app(\Inertia\Middleware::class)->version(request())])
                ->assertOk()
                ->assertJsonPath('component', 'Workspace')
                ->assertJsonPath('props.path', $path);
        }
    }
}

