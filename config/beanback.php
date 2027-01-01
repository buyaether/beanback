<?php

return [
    'fail_message' => env('SIMULATE_MESSAGE_FAILURE', false),
    'demo' => env('DEMO_MODE', true),
    'weather' => env('WEATHER_MODE', 'fixture'),
    'gemini' => [
        'key' => env('GEMINI_API_KEY'),
        'model' => env('GEMINI_MODEL') ?: 'gemini-3.1-flash-lite',
    ],
];
