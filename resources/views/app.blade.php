<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>BeanBack</title>
    <link rel="icon" type="image/svg+xml" href="/beanback.svg">
    @viteReactRefresh
    @vite('resources/js/app.tsx')
    @inertiaHead
</head>
<body>
@auth<form hidden id="logout" action="/logout" method="post">@csrf</form>@endauth
    @inertia
</body>
</html>
