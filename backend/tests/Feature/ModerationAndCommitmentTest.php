<?php

namespace Tests\Feature;

use App\Models\Room;
use App\Models\Statement;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ModerationAndCommitmentTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function createRoom(array $overrides = []): array
    {
        return $this->postJson('/api/rooms', array_merge([
            'title' => 'Evaluasi Pekan Olahraga',
            'question' => 'Apa yang perlu diperbaiki dari pekan olahraga tahun ini?',
            'language' => 'id',
            'category' => 'Evaluasi Acara',
            'academic_year' => '2026/2027',
            'seeds' => [
                'Jadwal pertandingan diumumkan lebih awal.',
                'Konsumsi peserta cukup dan tepat waktu.',
                'Wasilah wasit perlu lebih banyak untuk cabang beregu.',
                'Panitia perlu menyediakan tenda peneduh di area tunggu.',
            ],
        ], $overrides))->assertCreated()->json();
    }

    /**
     * @return array<string, string>
     */
    private function voter(int $number): array
    {
        return ['X-Voter-Token' => 'voter-token-'.str_pad((string) $number, 8, 'x')];
    }

    /**
     * @return array<string, string>
     */
    private function moderator(string $token): array
    {
        return ['X-Moderator-Token' => $token];
    }

    public function test_moderator_endpoints_reject_missing_or_wrong_token(): void
    {
        $room = $this->createRoom();
        $code = $room['room']['code'];

        $this->getJson("/api/rooms/{$code}/moderation")->assertForbidden()
            ->assertJsonPath('code', 'MODERATOR_UNAUTHORIZED');
        $this->getJson("/api/rooms/{$code}/moderation", $this->moderator('wrong-token'))->assertForbidden();
        $this->getJson("/api/rooms/{$code}/moderation", $this->moderator($room['moderatorToken']))
            ->assertOk()
            ->assertJsonPath('stats.approvedStatements', 4)
            ->assertJsonPath('stats.pendingStatements', 0);
    }

    public function test_moderator_can_approve_and_reject_pending_statements(): void
    {
        $room = $this->createRoom();
        $code = $room['room']['code'];
        $mod = $this->moderator($room['moderatorToken']);

        $first = $this->postJson("/api/rooms/{$code}/statements", [
            'text' => 'Tambahkan kategori lari estafet campuran.',
        ], $this->voter(1))->assertCreated()->json('statement');
        $second = $this->postJson("/api/rooms/{$code}/statements", [
            'text' => 'Kata-kata kasar yang tidak pantas.',
        ], $this->voter(1))->assertCreated()->json('statement');

        $this->getJson("/api/rooms/{$code}/moderation", $mod)
            ->assertJsonPath('stats.pendingStatements', 2)
            ->assertJsonCount(2, 'pending');

        // Rejecting without a reason is not allowed.
        $this->patchJson("/api/rooms/{$code}/statements/{$second['id']}", [
            'status' => 'rejected',
        ], $mod)->assertStatus(422)->assertJsonValidationErrors('rejection_reason');

        $this->patchJson("/api/rooms/{$code}/statements/{$first['id']}", [
            'status' => 'approved',
        ], $mod)->assertOk()->assertJsonPath('status', 'approved');

        $this->patchJson("/api/rooms/{$code}/statements/{$second['id']}", [
            'status' => 'rejected',
            'rejection_reason' => 'rude',
        ], $mod)->assertOk()->assertJsonPath('status', 'rejected');

        $public = $this->getJson("/api/rooms/{$code}")->assertOk();
        $public->assertJsonFragment(['text' => 'Tambahkan kategori lari estafet campuran.']);
        $public->assertJsonMissing(['text' => 'Kata-kata kasar yang tidak pantas.']);

        // The submitter can still see the status of their own statement.
        $own = $this->getJson("/api/rooms/{$code}", $this->voter(1))->assertOk();
        $own->assertJsonFragment([
            'text' => 'Kata-kata kasar yang tidak pantas.',
            'status' => 'rejected',
            'rejectionReason' => 'rude',
        ]);

        $moderation = $this->getJson("/api/rooms/{$code}/moderation", $mod)->assertOk();
        $moderation->assertJsonPath('stats.pendingStatements', 0);
        $moderation->assertJsonPath('stats.approvedStatements', 5);
        $moderation->assertJsonPath('stats.rejectedStatements', 1);
    }

    public function test_moderating_statement_from_another_room_returns_not_found(): void
    {
        $roomA = $this->createRoom();
        $roomB = $this->createRoom(['title' => 'Ruang Lain']);
        $statement = Statement::query()->where('room_id', '!=', Room::query()->where('code', $roomA['room']['code'])->value('id'))->firstOrFail();

        $this->patchJson("/api/rooms/{$roomA['room']['code']}/statements/{$statement->id}", [
            'status' => 'approved',
        ], $this->moderator($roomA['moderatorToken']))->assertNotFound();
    }

    public function test_disabling_moderation_auto_approves_pending_queue(): void
    {
        $room = $this->createRoom();
        $code = $room['room']['code'];
        $mod = $this->moderator($room['moderatorToken']);

        $this->postJson("/api/rooms/{$code}/statements", [
            'text' => 'Usulan yang tertahan di antrean.',
        ], $this->voter(1))->assertCreated();

        $this->patchJson("/api/rooms/{$code}/settings", [
            'moderation_enabled' => false,
        ], $mod)->assertOk()
            ->assertJsonPath('room.moderationEnabled', false)
            ->assertJsonPath('stats.pendingStatements', 0)
            ->assertJsonPath('stats.approvedStatements', 5);

        $this->getJson("/api/rooms/{$code}")->assertJsonFragment(['text' => 'Usulan yang tertahan di antrean.']);
    }

    public function test_moderator_can_create_and_update_commitments_with_history(): void
    {
        $room = $this->createRoom();
        $code = $room['room']['code'];
        $mod = $this->moderator($room['moderatorToken']);
        $statementId = $this->getJson("/api/rooms/{$code}")->json('statements.0.id');

        $created = $this->postJson("/api/rooms/{$code}/commitments", [
            'statement_id' => $statementId,
            'title' => 'Mengumumkan jadwal pertandingan H-3',
            'owner_name' => 'Sie Acara OSIS',
            'due_date' => '2027-01-15',
        ], $mod)->assertCreated()
            ->assertJsonPath('commitment.status', 'planned')
            ->assertJsonPath('commitment.ownerName', 'Sie Acara OSIS')
            ->assertJsonCount(1, 'commitment.updates');

        $commitmentId = $created->json('commitment.id');

        // Deferred requires a reason note.
        $this->patchJson("/api/rooms/{$code}/commitments/{$commitmentId}", [
            'status' => 'deferred',
        ], $mod)->assertStatus(422)->assertJsonPath('code', 'DEFERRED_NOTE_REQUIRED');

        $updated = $this->patchJson("/api/rooms/{$code}/commitments/{$commitmentId}", [
            'status' => 'in_progress',
            'update_note' => 'Draft jadwal sudah disusun dan menunggu persetujuan pembina.',
        ], $mod)->assertOk()
            ->assertJsonPath('commitment.status', 'in_progress')
            ->assertJsonCount(2, 'commitment.updates');

        // A previous progress note cannot double as the deferral reason.
        $this->patchJson("/api/rooms/{$code}/commitments/{$commitmentId}", [
            'status' => 'deferred',
        ], $mod)->assertStatus(422)->assertJsonPath('code', 'DEFERRED_NOTE_REQUIRED');

        $this->patchJson("/api/rooms/{$code}/commitments/{$commitmentId}", [
            'status' => 'deferred',
            'update_note' => 'Menunggu revisi kalender sekolah.',
        ], $mod)->assertOk()
            ->assertJsonPath('commitment.status', 'deferred')
            ->assertJsonCount(3, 'commitment.updates');

        // Public state exposes the progress timeline without a moderator token.
        $public = $this->getJson("/api/rooms/{$code}")->assertOk();
        $public->assertJsonPath('commitments.0.status', 'deferred');
        $public->assertJsonPath('commitments.0.updateNote', 'Menunggu revisi kalender sekolah.');
        $public->assertJsonCount(3, 'commitments.0.updates');

        // Commitment endpoints reject non-moderators.
        $this->postJson("/api/rooms/{$code}/commitments", [
            'title' => 'Palsu',
            'owner_name' => 'Siapa saja',
            'due_date' => '2027-02-01',
        ])->assertForbidden();
    }

    public function test_commitment_requires_valid_fields_and_statement_from_same_room(): void
    {
        $room = $this->createRoom();
        $code = $room['room']['code'];
        $mod = $this->moderator($room['moderatorToken']);

        $this->postJson("/api/rooms/{$code}/commitments", [
            'title' => '',
            'owner_name' => '',
            'due_date' => '15-01-2027',
        ], $mod)->assertStatus(422)->assertJsonValidationErrors(['title', 'owner_name', 'due_date']);

        $this->postJson("/api/rooms/{$code}/commitments", [
            'statement_id' => 99999,
            'title' => 'Tidak valid',
            'owner_name' => 'Sie Acara',
            'due_date' => '2027-01-15',
        ], $mod)->assertStatus(422)->assertJsonPath('code', 'STATEMENT_NOT_FOUND');
    }
}
