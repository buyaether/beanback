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

    private function loginOwner(array $credentials): void
    {
        $this->artisan('beanback:owner')
            ->expectsQuestion('Nama pemilik', $credentials['name'])
            ->expectsQuestion('Email', $credentials['email'])
            ->expectsQuestion('Kata sandi (10–72 karakter)', $credentials['password'])
            ->expectsQuestion('Konfirmasi kata sandi', $credentials['password_confirmation'])
            ->assertSuccessful();
        $this->post('/login', $credentials)->assertRedirect('/command-center');
    }

    public function test_private_profile_photo(): void
    {
        $owner = User::factory()->create()->refresh();
        $this->actingAs($owner)->post('/profile', ['name'=>'Ayu','photo'=>\Illuminate\Http\UploadedFile::fake()->image('foto.png', 400, 300)])->assertRedirect('/dashboard');
        $image = $this->get('/profile/photo')->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        $this->assertSame([192,192], array_slice(getimagesizefromstring($image->getContent()),0,2));
        $this->actingAs(User::factory()->create()->refresh())->get('/profile/photo')->assertNotFound();
        $this->actingAs($owner)->post('/profile', ['name'=>'Ayu','photo'=>'invalid'])->assertSessionHasErrors('photo');
        $this->post('/profile', ['name'=>'Ayu','remove_photo'=>1])->assertRedirect();
        $this->get('/profile/photo')->assertNotFound();
    }

    public function test_public_registration_is_closed(): void
    {
        $this->get('/register')->assertNotFound();
        $this->post('/register')->assertNotFound();
        $this->withoutVite()->get('/login')->assertDontSee('/register');
    }

    public function test_demo_and_persistent_stores(): void
    {
        $this->withoutVite();
        $this->get('/login')->assertOk()->assertSee('Coba Demo');
        $this->get('/dashboard?days=30')->assertOk()->assertSee('30 hari')->assertSee('Rp178.000');
        $demo = Shop::active()->id;
        $credentials = $this->account('first@example.test');
        $this->loginOwner($credentials);
        $this->get('/')->assertRedirect('/command-center');
        $this->get('/dashboard')->assertOk();
        $first = Shop::active();
        $this->assertNotSame($demo, $first->id);
        $this->get('/settings')->assertOk()->assertSeeInOrder(['Kelola Pegawai', 'Kelola Toko']);
        $this->get('/settings/store')->assertOk()->assertSee('Nama toko');
        $this->post('/settings', ['store' => 'Kopi Satu'])->assertRedirect('/settings');
        $this->post('/demo', ['action' => 'reset'])->assertForbidden();
        $this->post('/logout')->assertRedirect('/login');
        $this->loginOwner($this->account('second@example.test'));
        $this->get('/dashboard')->assertDontSee('Kopi Satu');
        $this->assertNotSame($first->id, Shop::active()->id);
        $this->post('/logout');
        $this->post('/login', $credentials)->assertRedirect('/command-center');
        $this->get('/dashboard')->assertSee('Kopi Satu');
        $this->assertSame($first->id, Shop::active()->id);
    }

    public function test_team_permissions(): void
    {
        $this->withoutVite();
        $this->loginOwner($this->account('owner@example.test'));
        $owner = auth()->user();
        $shop = Shop::active(true);
        foreach (['Manager', 'Kasir'] as $role) {
            $this->actingAs($owner)->post('/team', $this->account(strtolower($role).'@example.test') + compact('role'))->assertRedirect('/settings');
            $staff = User::whereRole($role)->firstOrFail();
            $this->actingAs($staff)->get('/')->assertRedirect($role === 'Kasir' ? '/pos' : '/command-center');
            $this->actingAs($staff)->get('/settings')->assertForbidden();
            $this->get('/settings/store')->assertForbidden();
            $this->post('/settings', ['store'=>'Lain'])->assertForbidden();
            $this->assertSame($shop->id, Shop::active()->id);
            $this->post('/demo', ['action' => 'approve'])->assertForbidden();
            $this->postJson('/api/missions/'.$shop->plan()['id'].'/decision', ['decision' => 'APPROVE'], ['Idempotency-Key' => 'a'])->assertForbidden();
        }
        $this->get('/pos')->assertOk()->assertDontSee('Dairy Lokal B');
        $this->get('/dashboard')->assertForbidden();
        $this->get('/api/orders')->assertForbidden();
        $this->get('/pos/menu')->assertForbidden();
        $this->post('/demo', ['action' => 'deleteMenu'])->assertForbidden();
        $this->post('/demo', ['action' => 'sale', 'cart' => [1], 'version' => $shop->state()['version']])->assertRedirect();
        $this->actingAs($owner)->get('/dashboard')->assertSee('Rp30.000');
        $this->post('/team/'.$staff->id.'/toggle')->assertRedirect();
        $this->actingAs($staff->refresh())->get('/pos')->assertForbidden();
    }

    public function test_password_recovery(): void
    {
        Notification::fake();
        $email = 'reset@example.test';
        $this->loginOwner($this->account($email));
        $this->post('/logout');
        $this->post('/forgot-password', compact('email'))->assertSessionHas('status');
        $user = User::firstOrFail();
        $token = Notification::sent($user, ResetPassword::class)->first()->token;
        $this->withoutVite()->get('/reset-password/'.$token.'?email='.$email)->assertOk();
        $password = 'sandi-pengganti';
        $this->post('/reset-password', compact('token', 'email', 'password') + ['password_confirmation' => $password])->assertRedirect('/login');
        $this->post('/login',compact('email','password'))->assertRedirect('/command-center');
    }
}
