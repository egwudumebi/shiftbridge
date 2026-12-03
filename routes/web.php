<?php

use App\Modules\Content\Controllers\SeoController;
use Illuminate\Support\Facades\Route;

Route::get('/sitemap.xml', [SeoController::class, 'sitemap']);
Route::get('/robots.txt', [SeoController::class, 'robots']);

Route::get('/{path?}', [SeoController::class, 'app'])->where('path', '^(?!api).*$');
