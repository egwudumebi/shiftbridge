<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\QueryException;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\Routing\Exception\RouteNotFoundException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->appendToGroup('api', [
            App\Modules\Core\Http\Middleware\AttachRequestId::class,
            App\Modules\Core\Http\Middleware\SecurityHeaders::class,
        ]);

        $middleware->appendToGroup('web', [
            App\Modules\Core\Http\Middleware\SecurityHeaders::class,
        ]);

        $middleware->throttleApi();

        $middleware->validateCsrfTokens(except: [
            'stripe/webhook',
            'api/stripe/webhook',
        ]);

        $middleware->redirectGuestsTo(function (Illuminate\Http\Request $request): ?string {
            if (str_starts_with((string) $request->path(), 'api')) {
                return null;
            }

            try {
                return route('login');
            } catch (RouteNotFoundException) {
                return null;
            }
        });

        $middleware->alias([
            'role' => App\Modules\Core\Middleware\CheckRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(static function (Illuminate\Http\Request $request): bool {
            return $request->is('api/*') || $request->expectsJson();
        });

        $exceptions->renderable(static function (Throwable $e, Illuminate\Http\Request $request) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null;
            }

            $status = 500;
            $code = 'INTERNAL_ERROR';
            $message = 'Server error.';
            $errors = null;

            if ($e instanceof AuthenticationException) {
                $status = 401;
                $code = 'UNAUTHENTICATED';
                $message = 'Unauthenticated.';
            } elseif ($e instanceof ValidationException) {
                $status = 422;
                $code = 'VALIDATION_FAILED';
                $message = 'The given data was invalid.';
                $errors = $e->errors();
            } elseif ($e instanceof AuthorizationException) {
                $status = 403;
                $code = 'FORBIDDEN';
                $message = $e->getMessage() !== '' ? $e->getMessage() : 'Forbidden.';
            } elseif ($e instanceof ModelNotFoundException) {
                $status = 404;
                $code = 'NOT_FOUND';
                $message = 'Not found.';
            } elseif ($e instanceof RouteNotFoundException) {
                $status = 404;
                $code = 'NOT_FOUND';
                $message = 'Not found.';
            } elseif ($e instanceof DomainException) {
                $status = 422;
                $code = 'ILLEGAL_TRANSITION';
                $message = $e->getMessage();
            } elseif ($e instanceof QueryException) {
                $status = 500;
                $code = 'DATABASE_ERROR';
                $message = 'Database error.';
            } elseif ($e instanceof HttpExceptionInterface) {
                $status = $e->getStatusCode();
                if ($status === 401) {
                    $code = 'UNAUTHENTICATED';
                    $message = 'Unauthenticated.';
                } elseif ($status === 403) {
                    $code = 'FORBIDDEN';
                    $message = 'Forbidden.';
                } elseif ($status === 404) {
                    $code = 'NOT_FOUND';
                    $message = 'Not found.';
                } else {
                    $code = 'HTTP_ERROR';
                    $message = $status >= 500
                        ? 'Server error.'
                        : ($e->getMessage() !== '' ? $e->getMessage() : 'Request failed.');
                }
            }

            $requestId = (string) ($request->attributes->get('request_id') ?? '');

            if ($requestId === '') {
                $requestId = (string) $request->headers->get('X-Request-Id', '');
            }

            if ($requestId === '') {
                $requestId = (string) Str::uuid();
            }

            $request->attributes->set('request_id', $requestId);

            $response = response()->json([
                'success' => false,
                'message' => $message,
                'errors' => $errors,
                'error' => [
                    'code' => $code,
                    'message' => $message,
                    'status' => $status,
                ],
                'meta' => [
                    'request_id' => $requestId,
                    'timestamp' => now()->toIso8601String(),
                ],
            ], $status);

            $response->headers->set('X-Request-Id', $requestId);

            return $response;
        });
    })->create();
