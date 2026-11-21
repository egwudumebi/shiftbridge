<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

final class OpenAiShiftTemplateService
{
    public function configured(): bool
    {
        return trim((string) config('services.openai.key', '')) !== '';
    }

    /**
     * @return list<array{id: string, title: string, description: string, hourly_rate: float, required_skills: list<string>, duration_hours: float, notes: string}>
     */
    public function generate(string $industry, string $roleType = '', string $description = ''): array
    {
        if (! $this->configured()) {
            throw new RuntimeException('OpenAI is not configured.');
        }

        $system = <<<'PROMPT'
You are a shift template generator for a staffing platform. Generate professional, detailed shift templates based on the employer's industry and role requirements.

Return a JSON object with a "templates" key containing exactly 3 shift template objects. Each object must have these exact fields:
- title: string (job title, max 60 chars)
- description: string (detailed job description, 100-200 words)
- hourly_rate: number (suggested hourly rate in USD based on industry standards)
- required_skills: string[] (array of 3-5 relevant skills)
- duration_hours: number (typical shift duration in hours)
- notes: string (additional instructions or requirements for workers)

Be specific and professional. Use industry-appropriate terminology. Ensure hourly rates are realistic for the role.
PROMPT;

        $user = 'Generate 3 shift templates for:'."\n"
            .'Industry: '.($industry !== '' ? $industry : 'General')."\n"
            .'Role Type: '.($roleType !== '' ? $roleType : 'General Labor')."\n"
            .($description !== '' ? 'Additional Context: '.$description."\n" : '')
            ."\nReturn only valid JSON.";

        $response = Http::withToken((string) config('services.openai.key'))
            ->timeout(45)
            ->acceptJson()
            ->post('https://api.openai.com/v1/chat/completions', [
                'model' => (string) config('services.openai.model', 'gpt-4o-mini'),
                'temperature' => 0.7,
                'response_format' => ['type' => 'json_object'],
                'messages' => [
                    ['role' => 'system', 'content' => $system],
                    ['role' => 'user', 'content' => $user],
                ],
            ]);

        if ($response->status() === 429) {
            throw new RuntimeException('Rate limit exceeded. Please try again later.');
        }

        if ($response->status() === 402) {
            throw new RuntimeException('AI credits exhausted. Please add credits to continue.');
        }

        if (! $response->successful()) {
            Log::warning('OpenAI shift templates failed', [
                'status' => $response->status(),
                'body' => mb_substr($response->body(), 0, 500),
            ]);

            throw new RuntimeException('Failed to generate templates.');
        }

        $content = (string) data_get($response->json(), 'choices.0.message.content', '');
        if ($content === '') {
            throw new RuntimeException('No content received from AI.');
        }

        $decoded = $this->parseJson($content);
        $raw = $decoded['templates'] ?? $decoded;
        if (! is_array($raw)) {
            throw new RuntimeException('AI response is not a list of templates.');
        }

        $templates = [];
        foreach (array_values($raw) as $index => $template) {
            if (! is_array($template)) {
                continue;
            }

            $skills = $template['required_skills'] ?? [];
            if (! is_array($skills)) {
                $skills = [];
            }

            $templates[] = [
                'id' => 'template-'.($index + 1),
                'title' => (string) ($template['title'] ?? 'Template '.($index + 1)),
                'description' => (string) ($template['description'] ?? ''),
                'hourly_rate' => is_numeric($template['hourly_rate'] ?? null) ? (float) $template['hourly_rate'] : 20.0,
                'required_skills' => array_values(array_map('strval', $skills)),
                'duration_hours' => is_numeric($template['duration_hours'] ?? null) ? (float) $template['duration_hours'] : 8.0,
                'notes' => (string) ($template['notes'] ?? ''),
            ];
        }

        if ($templates === []) {
            throw new RuntimeException('AI did not return any templates.');
        }

        return $templates;
    }

    /**
     * @return array<string, mixed>
     */
    private function parseJson(string $content): array
    {
        $clean = trim($content);
        if (str_starts_with($clean, '```json')) {
            $clean = substr($clean, 7);
        } elseif (str_starts_with($clean, '```')) {
            $clean = substr($clean, 3);
        }
        if (str_ends_with($clean, '```')) {
            $clean = substr($clean, 0, -3);
        }

        $decoded = json_decode(trim($clean), true);
        if (! is_array($decoded)) {
            throw new RuntimeException('Failed to parse AI response as JSON.');
        }

        return $decoded;
    }
}
