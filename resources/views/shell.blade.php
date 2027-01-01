<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>@yield('title') · BeanBack</title>
<link rel="icon" type="image/svg+xml" href="/beanback.svg">
@viteReactRefresh
@vite('resources/js/app.tsx')
</head>
<body>
@auth<form hidden id="logout" action="/logout" method="post">@csrf</form>@endauth
<div id="portal-navigation" data-photo="{{ auth()->user()?->avatar ? 1 : 0 }}" data-name="{{ auth()->user()?->name }}" data-role="{{ auth()->user()?->role }}"></div>
<main class="portalBody" @if($errors->any() || request()->has('days')) data-instant @endif>@yield('body')</main>
</body></html>
