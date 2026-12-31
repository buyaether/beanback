<?php

namespace Tests\Feature;

use App\Domain\Shop;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    private function account(string $email): array
    {
        return ['name' => 'Demo', 'email' => $email, 'password' => 'contoh-rahasia', 'password_confirmation' => 'contoh-rahasia'];
    }

    public function test_demo_and_persistent_stores(): void
    {
        $this->withoutVite();
        $this->get('/login')->assertOk()->assertSee('Coba Demo');
        $this->get('/dashboard?days=30')->assertOk()->assertSee('30 hari')->assertSee('Rp178.000');
        $demo = Shop::active()->id;
        $credentials = $this->account('first@example.test');
        $this->post('/register', $credentials)->assertRedirect('/dashboard');
        $this->get('/dashboard')->assertOk();
        $first = Shop::active();
        $this->assertNotSame($demo, $first->id);
        $this->post('/settings', ['store' => 'Kopi Satu'])->assertRedirect('/dashboard');
        $this->post('/demo', ['action' => 'reset'])->assertForbidden();
        $this->post('/logout')->assertRedirect('/login');
        $this->post('/register', $this->account('second@example.test'))->assertRedirect('/dashboard');
        $this->get('/dashboard')->assertDontSee('Kopi Satu');
        $this->assertNotSame($first->id, Shop::active()->id);
        $this->post('/logout');
        $this->post('/login', $credentials)->assertRedirect('/dashboard');
        $this->get('/dashboard')->assertSee('Kopi Satu');
        $this->assertSame($first->id, Shop::active()->id);
    }

    public function test_team_permissions(): void
    {
        $this->withoutVite();
        $this->post('/register', $this->account('owner@example.test'));
        $owner = auth()->user();
        $shop = Shop::active(true);
        foreach (['Manager', 'Kasir'] as $role) {
            $this->actingAs($owner)->post('/team', $this->account(strtolower($role).'@example.test') + compact('role'))->assertRedirect('/settings');
            $staff = User::whereRole($role)->firstOrFail();
            $this->actingAs($staff)->get('/settings')->assertForbidden();
            $this->assertSame($shop->id, Shop::active()->id);
            $this->post('/demo', ['action' => 'approve'])->assertForbidden();
            $this->postJson('/api/missions/'.$shop->plan()['id'].'/decision', ['decision' => 'APPROVE'], ['Idempotency-Key' => 'a'])->assertForbidden();
        }
        $this->get('/pos')->assertOk()->assertDontSee('Dairy Lokal B');
        $this->get('/dashboard')->assertForbidden();
        $this->get('/api/orders')->assertForbidden();
        $this->post('/demo', ['action' => 'sale', 'cart' => [1], 'version' => $shop->state()['version']])->assertRedirect();
        $this->actingAs($owner)->get('/dashboard')->assertSee('Rp30.000');
        $this->post('/team/'.$staff->id.'/toggle')->assertRedirect();
        $this->actingAs($staff->refresh())->get('/pos')->assertForbidden();
    }

    public function test_password_recovery(): void
    {
        Notification::fake();
        $email = 'reset@example.test';
        $this->post('/register', $this->account($email));
        $this->post('/logout');
        $this->post('/forgot-password', compact('email'))->assertSessionHas('status');
        $user = User::firstOrFail();
        $token = Notification::sent($user, ResetPassword::class)->first()->token;
        $this->withoutVite()->get('/reset-password/'.$token.'?email='.$email)->assertOk();
        $password = 'sandi-pengganti';
        $this->post('/reset-password', compact('token', 'email', 'password') + ['password_confirmation' => $password])->assertRedirect('/login');
        $this->post('/login',compact('email','password'))->assertRedirect('/dashboard');
    }
}
