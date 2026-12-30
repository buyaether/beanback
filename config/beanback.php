<?php

return [
    'demo' => env('DEMO_MODE', true),
    'weather' => env('WEATHER_MODE', 'fixture'),
    'gemini' => [
        'key' => env('GEMINI_API_KEY'),
        'model' => env('GEMINI_MODEL'),
    ],
];
