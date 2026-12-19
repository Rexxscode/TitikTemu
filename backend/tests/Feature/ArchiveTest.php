<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ArchiveTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function createRoom(array $overrides = []): array
    {
        return $this->postJson('/api/rooms', array_merge([
            'title' => 'Musyawarah Jam Belajar',
            'question' => 'Bagaimana kebijakan jam belajar yang adil?',
            'language' => 'id',
            'category' => 'Kebijakan Sekolah',
            'academic_year' => '2026/2027',
            'seeds' => [
                'Pernyataan pemantik satu tentang jam belajar.',
                'Pernyataan pemantik dua tentang istirahat.',
                'Pernyataan pemantik tiga tentang ekstrakurikuler.',
                'Pernyataan pemantik empat tentang perpustakaan.',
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

    private function castVotes(string $code, array $statementIds, int $voterCount = 8): void
    {
        for ($voter = 1; $voter <= $voterCount; $voter++) {
            $blocA = $voter <= intdiv($voterCount, 2);
            $pattern = [
                $statementIds[0] => 1,
                $statementIds[1] => $blocA ? 1 : -1,
                $statementIds[2] => $blocA ? -1 : 1,
                $statementIds[3] => 1,
            ];
            foreach ($pattern as $statementId => $value) {
                $this->postJson("/api/rooms/{$code}/votes", [
                    'statement_id' => $statementId,
                    'value' => $value,
                ], $this->voter($voter))->assertOk();
            }
        }
    }

    public function test_closing_room_freezes_snapshot_and_blocks_further_participation(): void
    {
        $room = $this->createRoom();
        $code = $room['room']['code'];
        $mod = ['X-Moderator-Token' => $room['moderatorToken']];
        $statementIds = collect($this->getJson("/api/rooms/{$code}")->json('statements'))->pluck('id')->all();
        $this->castVotes($code, $statementIds, 8);

        $this->postJson("/api/rooms/{$code}/commitments", [
            'statement_id' => $statementIds[0],
            'title' => 'Menetapkan jadwal belajar bersama',
            'owner_name' => 'Wakasek Kurikulum',
            'due_date' => '2027-01-20',
        ], $mod)->assertCreated();

        $closed = $this->postJson("/api/rooms/{$code}/close", [], $mod)->assertOk();
        $closed->assertJsonPath('room.status', 'closed');
        $closed->assertJsonPath('result.status', 'ok');
        $closed->assertJsonPath('result.k', 2);
        $closed->assertJsonPath('participantCount', 8);
        $closed->assertJsonCount(4, 'statements');
        $closed->assertJsonCount(1, 'commitments');
        $this->assertNotNull($closed->json('archivedAt'));
        $this->assertNotEmpty($closed->json('result.bridges'));
        $this->assertNotEmpty($closed->json('result.divisive'));

        // Closing twice is rejected.
        $this->postJson("/api/rooms/{$code}/close", [], $mod)->assertStatus(409)
            ->assertJsonPath('code', 'ROOM_ALREADY_CLOSED');

        // Closed rooms are read-only for participants.
        $this->postJson("/api/rooms/{$code}/votes", [
            'statement_id' => $statementIds[0],
            'value' => 1,
        ], $this->voter(99))->assertStatus(409)->assertJsonPath('code', 'ROOM_CLOSED');

        $this->postJson("/api/rooms/{$code}/statements", [
            'text' => 'Terlambat.',
        ], $this->voter(99))->assertStatus(409)->assertJsonPath('code', 'ROOM_CLOSED');

        // Public state still readable, now flagged closed.
        $state = $this->getJson("/api/rooms/{$code}")->assertOk();
        $state->assertJsonPath('room.status', 'closed');
        $state->assertJsonPath('commitments.0.status', 'planned');
    }

    public function test_commitments_can_still_be_updated_after_room_is_closed(): void
    {
        $room = $this->createRoom();
        $code = $room['room']['code'];
        $mod = ['X-Moderator-Token' => $room['moderatorToken']];
        $statementIds = collect($this->getJson("/api/rooms/{$code}")->json('statements'))->pluck('id')->all();
        $this->castVotes($code, $statementIds, 8);

        $commitmentId = $this->postJson("/api/rooms/{$code}/commitments", [
            'statement_id' => $statementIds[0],
            'title' => 'Menetapkan jadwal belajar bersama',
            'owner_name' => 'Wakasek Kurikulum',
            'due_date' => '2027-01-20',
        ], $mod)->assertCreated()->json('commitment.id');

        $this->postJson("/api/rooms/{$code}/close", [], $mod)->assertOk();

        $this->patchJson("/api/rooms/{$code}/commitments/{$commitmentId}", [
            'status' => 'done',
            'update_note' => 'Jadwal resmi sudah dibagikan ke seluruh kelas.',
        ], $mod)->assertOk()->assertJsonPath('commitment.status', 'done');

        $archive = $this->getJson("/api/archive/{$code}")->assertOk();
        $archive->assertJsonPath('commitments.0.status', 'done');
        $archive->assertJsonCount(2, 'commitments.0.updates');
    }

    public function test_room_closed_below_threshold_is_archived_as_insufficient_data(): void
    {
        $room = $this->createRoom();
        $code = $room['room']['code'];
        $mod = ['X-Moderator-Token' => $room['moderatorToken']];
        $statementIds = collect($this->getJson("/api/rooms/{$code}")->json('statements'))->pluck('id')->all();
        $this->castVotes($code, $statementIds, 2);

        $closed = $this->postJson("/api/rooms/{$code}/close", [], $mod)->assertOk();
        $closed->assertJsonPath('result.status', 'INSUFFICIENT_DATA');
        $closed->assertJsonPath('result.participantCount', 2);
        $closed->assertJsonPath('result.threshold.votersNeeded', 5);
    }

    public function test_archive_search_filters_by_keyword_category_and_year(): void
    {
        $first = $this->createRoom(['title' => 'Musyawarah Jam Belajar', 'category' => 'Kebijakan Sekolah', 'academic_year' => '2026/2027']);
        $second = $this->createRoom(['title' => 'Evaluasi Pekan Olahraga', 'category' => 'Evaluasi Acara', 'academic_year' => '2025/2026']);

        foreach ([$first, $second] as $room) {
            $code = $room['room']['code'];
            $statementIds = collect($this->getJson("/api/rooms/{$code}")->json('statements'))->pluck('id')->all();
            $this->castVotes($code, $statementIds, 8);
            $this->postJson("/api/rooms/{$code}/close", [], ['X-Moderator-Token' => $room['moderatorToken']])->assertOk();
        }

        $all = $this->getJson('/api/archive')->assertOk();
        $all->assertJsonCount(2, 'items');
        $all->assertJsonPath('filters.categories', ['Evaluasi Acara', 'Kebijakan Sekolah']);
        $all->assertJsonPath('filters.years', ['2026/2027', '2025/2026']);

        $this->getJson('/api/archive?q=olahraga')->assertOk()
            ->assertJsonCount(1, 'items')
            ->assertJsonPath('items.0.title', 'Evaluasi Pekan Olahraga');

        $this->getJson('/api/archive?category=Kebijakan%20Sekolah')->assertOk()
            ->assertJsonCount(1, 'items')
            ->assertJsonPath('items.0.code', $first['room']['code']);

        $this->getJson('/api/archive?year=2025/2026')->assertOk()
            ->assertJsonCount(1, 'items')
            ->assertJsonPath('items.0.code', $second['room']['code']);

        $this->getJson('/api/archive?q=tidak-ada-yang-cocok')->assertOk()->assertJsonCount(0, 'items');
    }

    public function test_archive_detail_returns_not_found_for_unknown_or_open_room(): void
    {
        $this->getJson('/api/archive/TIDAK1')->assertNotFound()->assertJsonPath('code', 'ARCHIVE_NOT_FOUND');

        $room = $this->createRoom();
        $this->getJson('/api/archive/'.$room['room']['code'])->assertNotFound();
    }
}
