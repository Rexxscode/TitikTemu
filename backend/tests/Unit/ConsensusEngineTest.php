<?php

namespace Tests\Unit;

use App\Domain\Consensus\ConsensusEngine;
use PHPUnit\Framework\TestCase;

class ConsensusEngineTest extends TestCase
{
    private ConsensusEngine $engine;

    protected function setUp(): void
    {
        parent::setUp();
        $this->engine = new ConsensusEngine;
    }

    /**
     * @param  array<int, string>  $ids
     * @return array<int, array{id: string, text: string}>
     */
    private function statements(array $ids): array
    {
        return array_map(fn (string $id): array => ['id' => $id, 'text' => "Statement {$id}"], $ids);
    }

    /**
     * @param  array<int, array{0: string, 1: string, 2: int}>  $rows
     * @return array<int, array{voterId: string, statementId: string, value: int}>
     */
    private function votes(array $rows): array
    {
        return array_map(fn (array $row): array => [
            'voterId' => $row[0],
            'statementId' => $row[1],
            'value' => $row[2],
        ], $rows);
    }

    /**
     * Build full votes from a matrix: rows are voters, columns are statement ids.
     *
     * @param  array<int, string>  $statementIds
     * @param  array<int, array<int, int>>  $rows
     * @return array<int, array{voterId: string, statementId: string, value: int}>
     */
    private function grid(array $statementIds, array $rows): array
    {
        $votes = [];
        foreach (array_values($rows) as $voterIndex => $row) {
            foreach (array_values($row) as $statementIndex => $value) {
                $votes[] = [
                    'voterId' => 'voter-'.($voterIndex + 1),
                    'statementId' => $statementIds[$statementIndex],
                    'value' => $value,
                ];
            }
        }

        return $votes;
    }

    public function test_returns_insufficient_data_when_voters_are_below_seven(): void
    {
        $ids = ['s1', 's2', 's3', 's4'];
        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 6));
        $rows = array_fill(0, 6, [1, 1, 1, 1]);

        $result = $this->engine->analyze($this->statements($ids), $voters, $this->grid($ids, $rows));

        $this->assertSame('INSUFFICIENT_DATA', $result['status']);
        $this->assertSame(6, $result['threshold']['voters']);
        $this->assertSame(1, $result['threshold']['votersNeeded']);
        $this->assertSame(0, $result['k']);
        $this->assertSame([], $result['clusters']);
        $this->assertSame([], $result['bridges']);
    }

    public function test_returns_insufficient_data_when_approved_statements_are_below_four(): void
    {
        $ids = ['s1', 's2', 's3'];
        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 8));
        $rows = array_fill(0, 8, [1, 1, 1]);

        $result = $this->engine->analyze($this->statements($ids), $voters, $this->grid($ids, $rows));

        $this->assertSame('INSUFFICIENT_DATA', $result['status']);
        $this->assertSame(1, $result['threshold']['statementsNeeded']);
    }

    public function test_returns_insufficient_data_when_coverage_is_below_sixty_percent(): void
    {
        $ids = ['s1', 's2', 's3', 's4', 's5'];
        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 8));
        $votes = [];
        for ($i = 1; $i <= 8; $i++) {
            for ($j = 1; $j <= 2; $j++) {
                $votes[] = ['voterId' => 'voter-'.$i, 'statementId' => $ids[$j - 1], 'value' => 1];
            }
        }

        $result = $this->engine->analyze($this->statements($ids), $voters, $votes);

        $this->assertSame('INSUFFICIENT_DATA', $result['status']);
        $this->assertEqualsWithDelta(0.4, $result['coverage'], 0.0001);
        $this->assertEqualsWithDelta(0.2, $result['threshold']['coverageNeeded'], 0.0001);
    }

    public function test_unanimous_room_collapses_to_a_single_consensus_cluster(): void
    {
        $ids = ['s1', 's2', 's3', 's4'];
        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 8));
        $rows = array_fill(0, 8, [1, 1, 1, 1]);

        $result = $this->engine->analyze($this->statements($ids), $voters, $this->grid($ids, $rows));

        $this->assertSame('ok', $result['status']);
        $this->assertSame(1, $result['k']);
        $this->assertCount(1, $result['clusters']);
        $this->assertSame(8, $result['clusters'][0]['size']);
        $this->assertEqualsWithDelta(0.9, $result['bridges'][0]['bridgeScore'], 0.0001);
        $this->assertEqualsWithDelta(0.0, $result['bridges'][0]['divisiveScore'], 0.0001);
        $this->assertTrue($result['bridges'][0]['consensus']);
    }

    public function test_two_sharp_blocs_are_detected_and_bridge_common_statements(): void
    {
        $ids = ['bridge-a', 'bridge-b', 'split-a', 'split-b', 'split-c', 'split-d'];
        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 8));
        $rows = [
            [1, 1, 1, 1, -1, -1],
            [1, 1, 1, 1, -1, -1],
            [1, 1, 1, 1, -1, -1],
            [1, 1, 1, 1, -1, -1],
            [1, 1, -1, -1, 1, 1],
            [1, 1, -1, -1, 1, 1],
            [1, 1, -1, -1, 1, 1],
            [1, 1, -1, -1, 1, 1],
        ];

        $result = $this->engine->analyze($this->statements($ids), $voters, $this->grid($ids, $rows));

        $this->assertSame('ok', $result['status']);
        $this->assertSame(2, $result['k']);
        $this->assertCount(2, $result['clusters']);
        $this->assertSame([4, 4], [$result['clusters'][0]['size'], $result['clusters'][1]['size']]);

        $topBridge = $result['bridges'][0];
        $this->assertContains($topBridge['statementId'], ['bridge-a', 'bridge-b']);
        $this->assertEqualsWithDelta((5 / 6) ** 2, $topBridge['bridgeScore'], 0.001);
        $this->assertTrue($topBridge['consensus']);

        $topDivisive = $result['divisive'][0];
        $this->assertContains($topDivisive['statementId'], ['split-a', 'split-b', 'split-c', 'split-d']);
        $this->assertEqualsWithDelta(4 / 6, $topDivisive['divisiveScore'], 0.001);
        $this->assertEqualsWithDelta((5 / 6) * (1 / 6), $topDivisive['bridgeScore'], 0.001);
        $this->assertFalse($topDivisive['consensus']);
        $this->assertCount(2, $topDivisive['groupApprovals']);
    }

    public function test_strong_bridge_across_three_groups_is_flagged_as_consensus(): void
    {
        $ids = ['common', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];
        // Three perfectly separated blocs (pairwise distance 4 on c1..c6).
        $signatures = [
            [1, 1, 1, -1, -1, -1],
            [1, -1, -1, 1, 1, -1],
            [-1, 1, -1, 1, -1, 1],
        ];
        $rows = [];
        foreach ($signatures as $signature) {
            for ($i = 0; $i < 8; $i++) {
                $rows[] = array_merge([1, 1], $signature);
            }
        }
        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 24));

        $result = $this->engine->analyze($this->statements($ids), $voters, $this->grid($ids, $rows));

        $this->assertSame('ok', $result['status']);
        $this->assertSame(3, $result['k']);
        $this->assertSame(24, $result['participantCount']);
        $common = collect($result['statements'])->firstWhere('statementId', 'common');
        $this->assertEqualsWithDelta(0.9, $common['groupApprovals'][0], 0.001);
        $this->assertEqualsWithDelta(0.9 ** 3, $common['bridgeScore'], 0.001);
        $this->assertTrue($common['consensus']);
        $this->assertCount(3, $common['groupApprovals']);
    }

    public function test_sparse_matrix_uses_mean_imputation_without_nan(): void
    {
        $ids = ['s1', 's2', 's3', 's4', 's5'];
        $rows = [];
        for ($i = 0; $i < 10; $i++) {
            $rows[] = [1, $i < 5 ? 1 : -1, $i < 5 ? 1 : -1, $i < 5 ? -1 : 1, 1];
        }
        // Remove four cells so coverage stays above 60% but below 100%.
        unset($rows[0][1], $rows[1][2], $rows[8][3], $rows[9][4]);

        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 10));
        $votes = [];
        foreach ($rows as $voterIndex => $row) {
            foreach ($row as $statementIndex => $value) {
                if ($value === null) {
                    continue;
                }
                $votes[] = [
                    'voterId' => 'voter-'.($voterIndex + 1),
                    'statementId' => $ids[$statementIndex],
                    'value' => $value,
                ];
            }
        }

        $result = $this->engine->analyze($this->statements($ids), $voters, $votes);

        $this->assertSame('ok', $result['status']);
        $this->assertSame(10, $result['participantCount']);
        $this->assertEqualsWithDelta(0.92, $result['coverage'], 0.001);
        foreach ($result['points'] as $point) {
            $this->assertTrue(is_finite($point['x']));
            $this->assertTrue(is_finite($point['y']));
        }
        foreach ($result['statements'] as $statement) {
            $this->assertTrue(is_finite($statement['bridgeScore']));
        }
    }

    public function test_skips_are_counted_as_coverage_but_not_as_agreement(): void
    {
        $ids = ['s1', 's2', 's3', 's4'];
        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 8));
        $rows = array_fill(0, 8, [1, 1, 0, 1]);

        $result = $this->engine->analyze($this->statements($ids), $voters, $this->grid($ids, $rows));

        $this->assertSame('ok', $result['status']);
        $this->assertEqualsWithDelta(1.0, $result['coverage'], 0.001);
        $skipped = collect($result['statements'])->firstWhere('statementId', 's3');
        // No decisive votes: Laplace-smoothed approval is neutral (1/2).
        $this->assertEqualsWithDelta(0.5, $skipped['minApproval'], 0.001);
        $this->assertEqualsWithDelta(0.5, $skipped['bridgeScore'], 0.001);
        $this->assertFalse($skipped['consensus']);
        $this->assertSame(0, $skipped['totalCount']);
    }

    public function test_viewer_is_located_in_the_correct_point(): void
    {
        $ids = ['s1', 's2', 's3', 's4'];
        $rows = [];
        for ($i = 0; $i < 4; $i++) {
            $rows[] = [1, 1, 1, 1];
        }
        for ($i = 0; $i < 4; $i++) {
            $rows[] = [-1, -1, -1, -1];
        }
        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 8));

        $result = $this->engine->analyze($this->statements($ids), $voters, $this->grid($ids, $rows), 'voter-6');

        $this->assertNotNull($result['viewer']);
        $this->assertSame('voter-6', $result['viewer']['voterId']);
        $point = collect($result['points'])->firstWhere('voterId', 'voter-6');
        $this->assertSame($point['cluster'], $result['viewer']['cluster']);
        $this->assertEqualsWithDelta($point['x'], $result['viewer']['x'], 0.0001);

        $anonymous = $this->engine->analyze($this->statements($ids), $voters, $this->grid($ids, $rows), 'not-here');
        $this->assertNull($anonymous['viewer']);
    }

    public function test_engine_is_deterministic_for_identical_input(): void
    {
        $ids = ['s1', 's2', 's3', 's4'];
        $rows = [
            [1, 1, -1, 0],
            [1, -1, 1, 0],
            [1, 1, 1, -1],
            [-1, 1, 1, 1],
            [-1, -1, 1, 1],
            [-1, 1, -1, 0],
            [1, -1, -1, 1],
            [-1, -1, -1, 0],
        ];
        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 8));
        $votes = $this->grid($ids, $rows);

        $first = $this->engine->analyze($this->statements($ids), $voters, $votes);
        $second = $this->engine->analyze($this->statements($ids), $voters, $votes);

        $this->assertSame($first, $second);
    }

    public function test_ignores_votes_for_unknown_statements_and_invalid_values(): void
    {
        $ids = ['s1', 's2', 's3', 's4'];
        $voters = array_map(fn (int $i): string => 'voter-'.$i, range(1, 8));
        $votes = $this->grid($ids, array_fill(0, 8, [1, 1, 1, 1]));
        $votes[] = ['voterId' => 'voter-1', 'statementId' => 'ghost', 'value' => 1];
        $votes[] = ['voterId' => 'voter-2', 'statementId' => 's1', 'value' => 9];

        $result = $this->engine->analyze($this->statements($ids), $voters, $votes);

        $this->assertSame('ok', $result['status']);
        $this->assertSame(8, $result['participantCount']);
        $this->assertEqualsWithDelta(1.0, $result['coverage'], 0.001);
    }
}
