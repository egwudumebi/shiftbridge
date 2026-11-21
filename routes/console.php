<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('shiftbridge:detect-no-shows')->everyFifteenMinutes();
Schedule::command('shiftbridge:send-reminders')->everyFifteenMinutes();
Schedule::command('shiftbridge:progress-broadcasts')->hourly();
Schedule::command('shiftbridge:release-escrow')->hourly();
Schedule::command('shiftbridge:recalculate-scores')->dailyAt('02:15');
