<?php

declare(strict_types=1);

namespace App\Modules\Core\Auth\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:6'],
            'first_name' => ['required', 'string', 'min:1', 'max:50'],
            'last_name' => ['required', 'string', 'min:1', 'max:50'],
            'role' => ['required', Rule::in(['worker', 'employer'])],
            'company_name' => ['nullable', 'string', 'max:255', 'required_if:role,employer'],
            'referral_code' => ['nullable', 'string', 'max:50'],
            'token_name' => ['nullable', 'string', 'max:255'],
        ];
    }
}
