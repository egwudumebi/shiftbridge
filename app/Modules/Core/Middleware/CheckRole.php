<?php

declare(strict_types=1);

namespace App\Modules\Core\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class CheckRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            abort(401);
        }

        $flattened = [];

        foreach ($roles as $chunk) {
            foreach (explode(',', $chunk) as $role) {
                $role = trim($role);
                if ($role !== '') {
                    $flattened[] = $role;
                }
            }
        }

        $roles = array_values(array_unique($flattened));

        if ($roles === []) {
            abort(403);
        }

        if (! $user->userRoles()->whereIn('role', $roles)->exists()) {
            abort(403);
        }

        return $next($request);
    }
}
