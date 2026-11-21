<?php

declare(strict_types=1);

namespace App\Modules\Messaging\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

final class TwilioService
{
    public function configured(): bool
    {
        return $this->sid() !== '' && $this->token() !== '' && $this->from() !== '';
    }

    public function send(string $to, string $body): bool
    {
        if (! $this->configured()) {
            return false;
        }

        $formatted = $this->formatPhone($to);
        if ($formatted === null) {
            return false;
        }

        if ($body === '' || strlen($body) > 1600) {
            return false;
        }

        try {
            $response = Http::asForm()
                ->withBasicAuth($this->sid(), $this->token())
                ->timeout(15)
                ->post('https://api.twilio.com/2010-04-01/Accounts/'.$this->sid().'/Messages.json', [
                    'To' => $formatted,
                    'From' => $this->from(),
                    'Body' => $body,
                ]);

            if (! $response->successful()) {
                Log::warning('Twilio SMS failed', [
                    'status' => $response->status(),
                    'error' => $response->json('message') ?? $response->body(),
                ]);

                return false;
            }

            return true;
        } catch (\Throwable $e) {
            Log::warning('Twilio SMS exception', ['message' => $e->getMessage()]);

            return false;
        }
    }

    public function formatPhone(string $raw): ?string
    {
        $clean = preg_replace('/[\s\-\(\)]/', '', $raw) ?? '';
        if ($clean === '') {
            return null;
        }

        if (! str_starts_with($clean, '+')) {
            $digits = preg_replace('/\D/', '', $clean) ?? '';
            if (strlen($digits) === 10) {
                $clean = '+1'.$digits;
            } elseif ($digits !== '') {
                $clean = '+'.$digits;
            } else {
                return null;
            }
        }

        if (! preg_match('/^\+[1-9]\d{6,14}$/', $clean)) {
            return null;
        }

        return $clean;
    }

    private function sid(): string
    {
        return trim((string) config('services.twilio.sid', ''));
    }

    private function token(): string
    {
        return trim((string) config('services.twilio.token', ''));
    }

    private function from(): string
    {
        return trim((string) config('services.twilio.from', ''));
    }
}
