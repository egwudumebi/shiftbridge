<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Support\CreatesUsers;
use Tests\TestCase;

final class MessagingTest extends TestCase
{
    use RefreshDatabase;
    use CreatesUsers;

    public function test_users_can_open_a_conversation_and_send_a_message(): void
    {
        $employer = $this->makeUser('employer');
        $worker = $this->makeUser('worker');

        Sanctum::actingAs($employer);
        $created = $this->postJson('/api/conversations', [
            'participant_id' => $worker->id,
        ])->assertCreated();

        $conversationId = $created->json('data.id');
        $this->assertNotEmpty($conversationId);

        $this->postJson('/api/conversations/'.$conversationId.'/messages', [
            'content' => 'Can you cover tomorrow?',
        ])->assertCreated()->assertJsonPath('data.content', 'Can you cover tomorrow?');

        Sanctum::actingAs($worker);
        $this->getJson('/api/conversations/'.$conversationId.'/messages')
            ->assertOk()
            ->assertJsonFragment(['content' => 'Can you cover tomorrow?']);
    }
}
