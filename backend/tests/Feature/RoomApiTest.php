<?php

namespace Tests\Feature;

use App\Models\Room;
use App\Models\Vote;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class RoomApiTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function createRoom(array $overrides = []): array
    {
        $payload = array_merge([
            'title' => 'Musyawarah Jam Belajar',
            'question' => 'Bagaimana kebijakan jam belajar yang adil untuk semua siswa?',
            'description' => 'Forum aspirasi OSIS periode 2026/2027.',
            'language' => 'id',
            'category' => 'Kebijakan Sekolah',
            'academic_year' => '2026/2027',
            'seeds' => [
                'Jam belajar tambahan sebaiknya diumumkan minimal tiga hari sebelumnya.',
                'Kegiatan ekstrakurikuler tidak boleh mengurangi jam istirahat siswa.',
                'Siswa perlu diberi pilihan belajar mandiri di perpustakaan.',
                'Evaluasi jam belajar dilakukan setiap akhir semester.',
            ],
        ], $overrides);

        $response = $this->postJson('/api/rooms', $payload);
        $response->assertCreated();

        return $response->json();
    }

    /**
     * @return array<string, string>
     */
    private function voter(int $number): array
    {
        return ['X-Voter-Token' => 'voter-token-'.str_pad((string) $number, 8, 'x')];
    }

    public function test_moderator_can_create_room_with_seed_statements(): void
    {
        $result = $this->createRoom();

        $this->assertMatchesRegularExpression('/^[A-Z0-9]{6}$/', $result['room']['code']);
        $this->assertSame('open', $result['room']['status']);
        $this->assertNotEmpty($result['moderatorToken']);

        $room = Room::query()->where('code', $result['room']['code'])->firstOrFail();
        $this->assertNotSame($result['moderatorToken'], $room->moderator_hash);
        $this->assertTrue(Hash::check($result['moderatorToken'], $room->moderator_hash));

        $state = $this->getJson('/api/rooms/'.$result['room']['code'])->assertOk();
        $state->assertJsonCount(4, 'statements');
        $state->assertJsonPath('statements.0.isSeed', true);
        $state->assertJsonMissingPath('room.moderatorHash');
        $state->assertJsonMissingPath('statements.0.voterToken');
    }

    public function test_room_creation_requires_three_to_five_seed_statements(): void
    {
        $this->postJson('/api/rooms', [
            'title' => 'Judul',
            'question' => 'Pertanyaan?',
            'language' => 'id',
            'seeds' => ['Hanya dua', 'Pernyataan pemantik'],
        ])->assertStatus(422)->assertJsonValidationErrors('seeds');

        $this->postJson('/api/rooms', [
            'title' => 'Judul',
            'question' => 'Pertanyaan?',
            'language' => 'id',
            'seeds' => ['A', 'B', 'C', 'D', 'E', 'F'],
        ])->assertStatus(422)->assertJsonValidationErrors('seeds');

        $this->postJson('/api/rooms', [
            'title' => 'Judul',
            'question' => 'Pertanyaan?',
            'language' => 'fr',
            'seeds' => ['A', 'B', 'C'],
        ])->assertStatus(422)->assertJsonValidationErrors('language');
    }

    public function test_room_code_lookup_is_case_insensitive(): void
    {
        $result = $this->createRoom();

        $this->getJson('/api/rooms/'.strtolower($result['room']['code']))->assertOk()
            ->assertJsonPath('room.code', $result['room']['code']);
        $this->getJson('/api/rooms/UNKNOWN1')->assertNotFound();
    }

    public function test_participant_can_vote_and_change_their_vote(): void
    {
        $result = $this->createRoom();
        $code = $result['room']['code'];
        $statementId = $this->getJson("/api/rooms/{$code}")->json('statements.0.id');
        $headers = $this->voter(1);

        $this->postJson("/api/rooms/{$code}/votes", [
            'statement_id' => $statementId,
            'value' => 1,
        ], $headers)->assertOk()->assertJsonPath('value', 1);

        $this->postJson("/api/rooms/{$code}/votes", [
            'statement_id' => $statementId,
            'value' => -1,
        ], $headers)->assertOk()->assertJsonPath('value', -1);

        $this->assertSame(1, Vote::query()->count());

        $state = $this->getJson("/api/rooms/{$code}", $headers)->assertOk();
        $state->assertJsonPath("myVotes.{$statementId}", -1);
        $state->assertJsonPath('stats.participants', 1);
        $state->assertJsonPath('stats.votesCast', 1);
    }

    public function test_voting_requires_valid_voter_token_and_value(): void
    {
        $result = $this->createRoom();
        $code = $result['room']['code'];
        $statementId = $this->getJson("/api/rooms/{$code}")->json('statements.0.id');

        $this->postJson("/api/rooms/{$code}/votes", [
            'statement_id' => $statementId,
            'value' => 1,
        ])->assertStatus(400)->assertJsonPath('code', 'VOTER_TOKEN_REQUIRED');

        $this->postJson("/api/rooms/{$code}/votes", [
            'statement_id' => $statementId,
            'value' => 1,
        ], ['X-Voter-Token' => 'short'])->assertStatus(400)->assertJsonPath('code', 'VOTER_TOKEN_INVALID');

        $this->postJson("/api/rooms/{$code}/votes", [
            'statement_id' => $statementId,
            'value' => 5,
        ], $this->voter(1))->assertStatus(422)->assertJsonValidationErrors('value');

        $this->postJson("/api/rooms/{$code}/votes", [
            'statement_id' => 99999,
            'value' => 1,
        ], $this->voter(1))->assertNotFound()->assertJsonPath('code', 'STATEMENT_NOT_FOUND');
    }

    public function test_participant_cannot_vote_on_a_statement_waiting_for_moderation(): void
    {
        $result = $this->createRoom();
        $code = $result['room']['code'];

        $submitted = $this->postJson("/api/rooms/{$code}/statements", [
            'text' => 'Sekolah sebaiknya menyediakan lebih banyak colokan listrik.',
        ], $this->voter(1))->assertCreated();

        $pendingId = $submitted->json('statement.id');
        $this->assertSame('pending', $submitted->json('statement.status'));

        $this->postJson("/api/rooms/{$code}/votes", [
            'statement_id' => $pendingId,
            'value' => 1,
        ], $this->voter(2))->assertStatus(422)->assertJsonPath('code', 'STATEMENT_NOT_AVAILABLE');
    }

    public function test_statement_length_is_capped_at_two_hundred_characters(): void
    {
        $result = $this->createRoom();
        $code = $result['room']['code'];

        $this->postJson("/api/rooms/{$code}/statements", [
            'text' => str_repeat('a', 201),
        ], $this->voter(1))->assertStatus(422)->assertJsonValidationErrors('text');

        $this->postJson("/api/rooms/{$code}/statements", [
            'text' => '   ',
        ], $this->voter(1))->assertStatus(422)->assertJsonValidationErrors('text');
    }

    public function test_voter_can_submit_at_most_three_statements_per_five_minutes(): void
    {
        $result = $this->createRoom();
        $code = $result['room']['code'];
        $headers = $this->voter(1);

        foreach (range(1, 3) as $number) {
            $this->postJson("/api/rooms/{$code}/statements", [
                'text' => "Usulan peserta nomor {$number}",
            ], $headers)->assertCreated();
        }

        $limited = $this->postJson("/api/rooms/{$code}/statements", [
            'text' => 'Usulan keempat yang harus ditahan.',
        ], $headers)->assertStatus(429)->assertJsonPath('code', 'RATE_LIMITED');
        $this->assertGreaterThan(0, $limited->json('retryAfterSeconds'));

        // Another participant still has their own quota.
        $this->postJson("/api/rooms/{$code}/statements", [
            'text' => 'Usulan dari peserta lain.',
        ], $this->voter(2))->assertCreated();

        // After the window passes the quota resets.
        $this->travel(6)->minutes();
        $this->postJson("/api/rooms/{$code}/statements", [
            'text' => 'Usulan setelah jeda lima menit.',
        ], $headers)->assertCreated();
    }

    public function test_room_can_be_created_with_moderation_disabled(): void
    {
        $result = $this->createRoom(['moderation_enabled' => false]);
        $code = $result['room']['code'];
        $this->assertFalse($result['room']['moderationEnabled']);

        $submitted = $this->postJson("/api/rooms/{$code}/statements", [
            'text' => 'Usulan yang langsung tampil.',
        ], $this->voter(1))->assertCreated();

        $this->assertSame('approved', $submitted->json('statement.status'));
        $this->getJson("/api/rooms/{$code}")->assertJsonFragment(['text' => 'Usulan yang langsung tampil.']);
    }

    public function test_matrix_endpoint_is_anonymous_and_labels_the_viewer(): void
    {
        $result = $this->createRoom();
        $code = $result['room']['code'];
        $statements = $this->getJson("/api/rooms/{$code}")->json('statements');
        $headers = $this->voter(1);

        foreach ($statements as $statement) {
            $this->postJson("/api/rooms/{$code}/votes", [
                'statement_id' => $statement['id'],
                'value' => 1,
            ], $headers)->assertOk();
        }
        $this->postJson("/api/rooms/{$code}/votes", [
            'statement_id' => $statements[0]['id'],
            'value' => 1,
        ], $this->voter(2))->assertOk();

        $raw = $this->getJson("/api/rooms/{$code}/matrix", $headers)->assertOk();
        $raw->assertJsonPath('viewerId', 'v1');
        $raw->assertJsonPath('voters', ['v1', 'v2']);

        $json = $raw->getContent();
        $this->assertStringNotContainsString('voter-token-', $json);
        $this->assertStringNotContainsString(hash('sha256', $headers['X-Voter-Token']), $json);
        $this->assertCount(5, $raw->json('votes'));
    }
}
