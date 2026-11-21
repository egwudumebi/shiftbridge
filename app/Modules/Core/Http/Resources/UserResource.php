<?php

declare(strict_types=1);

namespace App\Modules\Core\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $roles = $this->whenLoaded('userRoles', function () {
            return $this->userRoles->pluck('role')->values()->all();
        });

        $primaryRole = $this->whenLoaded('userRoles', function () {
            $role = $this->userRoles->sortByDesc('created_at')->first()?->role;

            return $role !== null ? (string) $role : null;
        });

        return [
            'id' => (string) $this->id,
            'email' => $this->email,
            'email_verified_at' => $this->email_verified_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'role' => $primaryRole,
            'roles' => $roles,
            'mfa_enabled' => $this->mfa_confirmed_at !== null,
            'profile' => $this->whenLoaded('profile', function () {
                if (! $this->profile) {
                    return null;
                }

                return [
                    'id' => (string) $this->profile->id,
                    'user_id' => (string) $this->profile->user_id,
                    'email' => $this->profile->email,
                    'first_name' => $this->profile->first_name,
                    'last_name' => $this->profile->last_name,
                    'phone' => $this->profile->phone,
                    'avatar_url' => $this->profile->avatar_url,
                    'company_name' => $this->profile->company_name,
                    'bio' => $this->profile->bio,
                    'skills' => $this->profile->skills,
                    'certifications' => $this->profile->certifications,
                    'is_verified' => (bool) $this->profile->is_verified,
                    'verification_status' => $this->profile->verification_status,
                    'location_address' => $this->profile->location_address,
                    'location_lat' => $this->profile->location_lat,
                    'location_lng' => $this->profile->location_lng,
                    'preferred_radius_miles' => $this->profile->preferred_radius_miles,
                    'hourly_rate_min' => $this->profile->hourly_rate_min,
                    'hourly_rate_max' => $this->profile->hourly_rate_max,
                    'created_at' => $this->profile->created_at?->toIso8601String(),
                    'updated_at' => $this->profile->updated_at?->toIso8601String(),
                ];
            }),
        ];
    }
}
