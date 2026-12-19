<?php

namespace App\Domain\Consensus;

/**
 * Pure bridging-consensus engine (PCA + k-means + silhouette + Bridge Score).
 *
 * Mirrors frontend/src/engine so the backend can freeze the exact same result
 * shape into an Archive Mufakat snapshot without depending on a browser.
 */
final class ConsensusEngine
{
    public const MIN_VOTERS = 7;

    public const MIN_STATEMENTS = 4;

    public const MIN_COVERAGE = 0.6;

    public const SILHOUETTE_MIN = 0.2;

    public const CONSENSUS_THRESHOLD = 0.6;

    private const POWER_ITERATIONS = 200;

    private const POWER_TOLERANCE = 1e-9;

    private const KMEANS_MAX_ITERATIONS = 100;

    private const ROUNDING = 6;

    /**
     * @param  array<int, array{id: mixed, text?: string}>  $statements
     * @param  array<int, mixed>  $voters
     * @param  array<int, array{voterId: mixed, statementId: mixed, value: int}>  $votes
     * @return array<string, mixed>
     */
    public function analyze(array $statements, array $voters = [], array $votes = [], ?string $viewerId = null): array
    {
        $normalizedStatements = [];
        foreach (array_values($statements) as $statement) {
            $normalizedStatements[] = [
                'id' => (string) $statement['id'],
                'text' => (string) ($statement['text'] ?? ''),
            ];
        }
        $statementCount = count($normalizedStatements);
        $statementIndex = [];
        foreach ($normalizedStatements as $index => $statement) {
            $statementIndex[$statement['id']] = $index;
        }

        $rawByVoter = [];
        foreach ($votes as $vote) {
            $voterId = (string) $vote['voterId'];
            $statementId = (string) $vote['statementId'];
            if (! isset($statementIndex[$statementId])) {
                continue;
            }
            $value = (int) $vote['value'];
            if (! in_array($value, [1, -1, 0], true)) {
                continue;
            }
            $rawByVoter[$voterId][$statementIndex[$statementId]] = $value;
        }

        $activeVoters = [];
        $seen = [];
        foreach ($voters as $voterId) {
            $voterId = (string) $voterId;
            if (isset($rawByVoter[$voterId]) && ! isset($seen[$voterId])) {
                $seen[$voterId] = true;
                $activeVoters[] = $voterId;
            }
        }
        foreach (array_keys($rawByVoter) as $voterId) {
            $voterId = (string) $voterId;
            if (! isset($seen[$voterId])) {
                $seen[$voterId] = true;
                $activeVoters[] = $voterId;
            }
        }

        $voterCount = count($activeVoters);
        $filledCells = 0;
        foreach ($rawByVoter as $row) {
            $filledCells += count($row);
        }
        $coverage = ($voterCount > 0 && $statementCount > 0)
            ? $filledCells / ($voterCount * $statementCount)
            : 0.0;

        $threshold = [
            'minVoters' => self::MIN_VOTERS,
            'minStatements' => self::MIN_STATEMENTS,
            'minCoverage' => self::MIN_COVERAGE,
            'voters' => $voterCount,
            'statements' => $statementCount,
            'coverage' => round($coverage, 4),
            'votersNeeded' => max(0, self::MIN_VOTERS - $voterCount),
            'statementsNeeded' => max(0, self::MIN_STATEMENTS - $statementCount),
            'coverageNeeded' => round(max(0.0, self::MIN_COVERAGE - $coverage), 4),
        ];

        if (
            $voterCount < self::MIN_VOTERS
            || $statementCount < self::MIN_STATEMENTS
            || $coverage < self::MIN_COVERAGE - 1e-12
        ) {
            return $this->insufficientResult($threshold, $voterCount, $statementCount, $coverage);
        }

        // Mean-impute empty cells using the column mean of present votes.
        $columnMean = [];
        for ($s = 0; $s < $statementCount; $s++) {
            $sum = 0.0;
            $count = 0;
            foreach ($activeVoters as $voterId) {
                if (isset($rawByVoter[$voterId][$s])) {
                    $sum += $rawByVoter[$voterId][$s];
                    $count++;
                }
            }
            $columnMean[$s] = $count > 0 ? $sum / $count : 0.0;
        }

        $matrix = [];
        $columnSums = array_fill(0, $statementCount, 0.0);
        for ($i = 0; $i < $voterCount; $i++) {
            $voterId = $activeVoters[$i];
            $row = [];
            for ($s = 0; $s < $statementCount; $s++) {
                $value = (float) ($rawByVoter[$voterId][$s] ?? $columnMean[$s]);
                $row[] = $value;
                $columnSums[$s] += $value;
            }
            $matrix[] = $row;
        }

        $columnMeans = [];
        for ($s = 0; $s < $statementCount; $s++) {
            $columnMeans[$s] = $columnSums[$s] / $voterCount;
        }

        $centered = [];
        for ($i = 0; $i < $voterCount; $i++) {
            $row = [];
            for ($s = 0; $s < $statementCount; $s++) {
                $row[] = $matrix[$i][$s] - $columnMeans[$s];
            }
            $centered[] = $row;
        }

        [$axisX, $axisY] = $this->principalAxes($centered, $voterCount, $statementCount);

        $coordinates = [];
        for ($i = 0; $i < $voterCount; $i++) {
            $coordinates[] = [
                'x' => $this->dot($centered[$i], $axisX),
                'y' => $this->dot($centered[$i], $axisY),
            ];
        }

        [$rawLabels, $rawK] = $this->cluster($coordinates);

        // Relabel clusters by size (desc) then centroid x (asc) for stable naming.
        $members = [];
        for ($i = 0; $i < $voterCount; $i++) {
            $members[$rawLabels[$i]][] = $i;
        }
        $oldIds = array_keys($members);
        usort($oldIds, function (int $a, int $b) use ($members, $coordinates): int {
            $sizeCompare = count($members[$b]) <=> count($members[$a]);
            if ($sizeCompare !== 0) {
                return $sizeCompare;
            }

            return $this->centroidX($members[$a], $coordinates) <=> $this->centroidX($members[$b], $coordinates);
        });
        $remap = [];
        foreach ($oldIds as $newId => $oldId) {
            $remap[$oldId] = $newId;
        }
        $labels = [];
        for ($i = 0; $i < $voterCount; $i++) {
            $labels[$i] = $remap[$rawLabels[$i]];
        }
        $clusterCount = count($oldIds);

        $clusters = [];
        for ($g = 0; $g < $clusterCount; $g++) {
            $memberIndexes = $members[$oldIds[$g]];
            $sumX = 0.0;
            $sumY = 0.0;
            foreach ($memberIndexes as $i) {
                $sumX += $coordinates[$i]['x'];
                $sumY += $coordinates[$i]['y'];
            }
            $size = count($memberIndexes);
            $clusters[] = [
                'id' => $g,
                'size' => $size,
                'centroid' => [
                    round($sumX / $size, self::ROUNDING),
                    round($sumY / $size, self::ROUNDING),
                ],
            ];
        }

        $points = [];
        for ($i = 0; $i < $voterCount; $i++) {
            $points[] = [
                'voterId' => $activeVoters[$i],
                'x' => round($coordinates[$i]['x'], self::ROUNDING),
                'y' => round($coordinates[$i]['y'], self::ROUNDING),
                'cluster' => $labels[$i],
            ];
        }

        $statementResults = [];
        for ($s = 0; $s < $statementCount; $s++) {
            $agreeTotal = 0;
            $decisiveTotal = 0;
            $groupApprovals = [];
            for ($g = 0; $g < $clusterCount; $g++) {
                $agree = 0;
                $decisive = 0;
                foreach ($members[$oldIds[$g]] as $i) {
                    $voterId = $activeVoters[$i];
                    if (! isset($rawByVoter[$voterId][$s])) {
                        continue;
                    }
                    $value = $rawByVoter[$voterId][$s];
                    if ($value === 0) {
                        continue;
                    }
                    $decisive++;
                    if ($value === 1) {
                        $agree++;
                    }
                }
                $agreeTotal += $agree;
                $decisiveTotal += $decisive;
                $groupApprovals[] = ($agree + 1) / ($decisive + 2);
            }

            $bridgeScore = 1.0;
            foreach ($groupApprovals as $approval) {
                $bridgeScore *= $approval;
            }
            $minApproval = min($groupApprovals);
            $maxApproval = max($groupApprovals);

            $statementResults[] = [
                'statementId' => $normalizedStatements[$s]['id'],
                'index' => $s,
                'agreeCount' => $agreeTotal,
                'totalCount' => $decisiveTotal,
                'bridgeScore' => round($bridgeScore, self::ROUNDING),
                'divisiveScore' => round($maxApproval - $minApproval, self::ROUNDING),
                'minApproval' => round($minApproval, self::ROUNDING),
                'maxApproval' => round($maxApproval, self::ROUNDING),
                'groupApprovals' => array_map(
                    fn (float $approval): float => round($approval, self::ROUNDING),
                    $groupApprovals
                ),
                'consensus' => $bridgeScore >= self::CONSENSUS_THRESHOLD - 1e-12,
            ];
        }

        $bridges = $statementResults;
        usort($bridges, function (array $a, array $b): int {
            if ($a['bridgeScore'] !== $b['bridgeScore']) {
                return $b['bridgeScore'] <=> $a['bridgeScore'];
            }
            if ($a['minApproval'] !== $b['minApproval']) {
                return $b['minApproval'] <=> $a['minApproval'];
            }

            return $a['index'] <=> $b['index'];
        });

        $divisive = $statementResults;
        usort($divisive, function (array $a, array $b): int {
            if ($a['divisiveScore'] !== $b['divisiveScore']) {
                return $b['divisiveScore'] <=> $a['divisiveScore'];
            }

            return $a['index'] <=> $b['index'];
        });

        $viewer = null;
        if ($viewerId !== null) {
            $viewerIndex = array_search((string) $viewerId, $activeVoters, true);
            if ($viewerIndex !== false) {
                $viewer = [
                    'voterId' => $activeVoters[$viewerIndex],
                    'cluster' => $labels[$viewerIndex],
                    'x' => round($coordinates[$viewerIndex]['x'], self::ROUNDING),
                    'y' => round($coordinates[$viewerIndex]['y'], self::ROUNDING),
                ];
            }
        }

        return [
            'status' => 'ok',
            'threshold' => $threshold,
            'participantCount' => $voterCount,
            'statementCount' => $statementCount,
            'coverage' => round($coverage, 4),
            'k' => $clusterCount,
            'silhouette' => round($this->lastSilhouette, 4),
            'clusters' => $clusters,
            'points' => $points,
            'statements' => $statementResults,
            'bridges' => array_values($bridges),
            'divisive' => array_values($divisive),
            'viewer' => $viewer,
        ];
    }

    private float $lastSilhouette = 0.0;

    /**
     * @param  array<string, mixed>  $threshold
     * @return array<string, mixed>
     */
    private function insufficientResult(array $threshold, int $voters, int $statements, float $coverage): array
    {
        return [
            'status' => 'INSUFFICIENT_DATA',
            'threshold' => $threshold,
            'participantCount' => $voters,
            'statementCount' => $statements,
            'coverage' => round($coverage, 4),
            'k' => 0,
            'silhouette' => 0.0,
            'clusters' => [],
            'points' => [],
            'statements' => [],
            'bridges' => [],
            'divisive' => [],
            'viewer' => null,
        ];
    }

    /**
     * Power iteration on Xc^T Xc without materialising the covariance matrix.
     *
     * @param  array<int, array<int, float>>  $centered
     * @return array{0: array<int, float>, 1: array<int, float>}
     */
    private function principalAxes(array $centered, int $n, int $s): array
    {
        $apply = function (array $vector) use ($centered, $n, $s): array {
            $u = array_fill(0, $s, 0.0);
            for ($i = 0; $i < $n; $i++) {
                $row = $centered[$i];
                $projection = 0.0;
                for ($j = 0; $j < $s; $j++) {
                    $projection += $row[$j] * $vector[$j];
                }
                for ($j = 0; $j < $s; $j++) {
                    $u[$j] += $row[$j] * $projection;
                }
            }

            return $u;
        };

        $seedX = [];
        for ($j = 0; $j < $s; $j++) {
            $seedX[] = sin($j + 1);
        }
        $axisX = $this->normalize($seedX);
        if ($axisX === null) {
            $axisX = $this->basisVector($s, 0);
        }
        for ($iteration = 0; $iteration < self::POWER_ITERATIONS; $iteration++) {
            $next = $this->normalize($apply($axisX));
            if ($next === null) {
                break;
            }
            $converged = $this->norm($this->subtract($next, $axisX)) < self::POWER_TOLERANCE
                || $this->norm($this->add($next, $axisX)) < self::POWER_TOLERANCE;
            $axisX = $next;
            if ($converged) {
                break;
            }
        }
        $axisX = $this->canonicalSign($axisX);

        $seedY = [];
        for ($j = 0; $j < $s; $j++) {
            $seedY[] = cos($j + 1);
        }
        $axisY = $this->orthogonalize($this->normalize($seedY) ?? $this->basisVector($s, $s > 1 ? 1 : 0), $axisX);
        if ($axisY === null) {
            $axisY = $this->basisVector($s, $s > 1 ? 1 : 0);
            $axisY = $this->orthogonalize($axisY, $axisX) ?? array_fill(0, $s, 0.0);
        }
        for ($iteration = 0; $iteration < self::POWER_ITERATIONS; $iteration++) {
            $applied = $apply($axisY);
            $next = $this->orthogonalize($applied, $axisX);
            if ($next === null) {
                $axisY = array_fill(0, $s, 0.0);
                break;
            }
            $converged = $this->norm($this->subtract($next, $axisY)) < self::POWER_TOLERANCE
                || $this->norm($this->add($next, $axisY)) < self::POWER_TOLERANCE;
            $axisY = $next;
            if ($converged) {
                break;
            }
        }
        $axisY = $this->canonicalSign($axisY);

        return [$axisX, $axisY];
    }

    /**
     * @param  array<int, array{x: float, y: float}>  $points
     * @return array{0: array<int, int>, 1: int}
     */
    private function cluster(array $points): array
    {
        $n = count($points);
        $best = null;

        foreach ([2, 3] as $k) {
            if ($n < $k) {
                continue;
            }
            $labels = $this->kmeans($points, $k);
            if ($labels === null) {
                continue;
            }
            $silhouette = $this->silhouette($points, $labels, $k);
            if ($best === null || $silhouette > $best['silhouette'] + 1e-12) {
                $best = ['labels' => $labels, 'k' => $k, 'silhouette' => $silhouette];
            }
        }

        if ($best === null || $best['silhouette'] < self::SILHOUETTE_MIN) {
            $this->lastSilhouette = $best['silhouette'] ?? 0.0;

            return [array_fill(0, $n, 0), 1];
        }

        $this->lastSilhouette = $best['silhouette'];

        return [$best['labels'], $best['k']];
    }

    /**
     * Deterministic farthest-first k-means.
     *
     * @param  array<int, array{x: float, y: float}>  $points
     * @return array<int, int>|null
     */
    private function kmeans(array $points, int $k): ?array
    {
        $n = count($points);

        // First centroid: farthest from origin (tie: lowest index).
        $first = 0;
        $maxDistance = -1.0;
        for ($i = 0; $i < $n; $i++) {
            $distance = $points[$i]['x'] ** 2 + $points[$i]['y'] ** 2;
            if ($distance > $maxDistance + 1e-12) {
                $maxDistance = $distance;
                $first = $i;
            }
        }
        $centroids = [$points[$first]];
        while (count($centroids) < $k) {
            $farthest = 0;
            $bestDistance = -1.0;
            for ($i = 0; $i < $n; $i++) {
                $minDistance = INF;
                foreach ($centroids as $centroid) {
                    $minDistance = min($minDistance, $this->squaredDistance($points[$i], $centroid));
                }
                if ($minDistance > $bestDistance + 1e-12) {
                    $bestDistance = $minDistance;
                    $farthest = $i;
                }
            }
            $centroids[] = $points[$farthest];
        }

        $labels = array_fill(0, $n, 0);
        for ($iteration = 0; $iteration < self::KMEANS_MAX_ITERATIONS; $iteration++) {
            $newLabels = [];
            $sumX = array_fill(0, $k, 0.0);
            $sumY = array_fill(0, $k, 0.0);
            $counts = array_fill(0, $k, 0);
            for ($i = 0; $i < $n; $i++) {
                $nearest = 0;
                $bestDistance = INF;
                for ($c = 0; $c < $k; $c++) {
                    $distance = $this->squaredDistance($points[$i], $centroids[$c]);
                    if ($distance < $bestDistance - 1e-12) {
                        $bestDistance = $distance;
                        $nearest = $c;
                    }
                }
                $newLabels[$i] = $nearest;
                $sumX[$nearest] += $points[$i]['x'];
                $sumY[$nearest] += $points[$i]['y'];
                $counts[$nearest]++;
            }
            for ($c = 0; $c < $k; $c++) {
                if ($counts[$c] === 0) {
                    return null;
                }
                $centroids[$c] = ['x' => $sumX[$c] / $counts[$c], 'y' => $sumY[$c] / $counts[$c]];
            }
            if ($newLabels === $labels && $iteration > 0) {
                break;
            }
            $labels = $newLabels;
        }

        return $labels;
    }

    /**
     * @param  array<int, array{x: float, y: float}>  $points
     * @param  array<int, int>  $labels
     */
    private function silhouette(array $points, array $labels, int $k): float
    {
        $n = count($points);
        $distances = [];
        for ($i = 0; $i < $n; $i++) {
            for ($j = $i + 1; $j < $n; $j++) {
                $d = sqrt($this->squaredDistance($points[$i], $points[$j]));
                $distances[$i][$j] = $d;
                $distances[$j][$i] = $d;
            }
            $distances[$i][$i] = 0.0;
        }

        $total = 0.0;
        for ($i = 0; $i < $n; $i++) {
            $ownCluster = $labels[$i];
            $ownSum = 0.0;
            $ownCount = 0;
            for ($j = 0; $j < $n; $j++) {
                if ($j !== $i && $labels[$j] === $ownCluster) {
                    $ownSum += $distances[$i][$j];
                    $ownCount++;
                }
            }
            if ($ownCount === 0) {
                continue;
            }
            $a = $ownSum / $ownCount;
            $b = INF;
            for ($c = 0; $c < $k; $c++) {
                if ($c === $ownCluster) {
                    continue;
                }
                $sum = 0.0;
                $count = 0;
                for ($j = 0; $j < $n; $j++) {
                    if ($labels[$j] === $c) {
                        $sum += $distances[$i][$j];
                        $count++;
                    }
                }
                if ($count > 0) {
                    $b = min($b, $sum / $count);
                }
            }
            if (! is_finite($b)) {
                continue;
            }
            $denominator = max($a, $b);
            $total += $denominator > 1e-12 ? ($b - $a) / $denominator : 0.0;
        }

        return $total / $n;
    }

    /**
     * @param  array<int, array{x: float, y: float}>  $points
     * @param  array<int, int>  $memberIndexes
     */
    private function centroidX(array $memberIndexes, array $points): float
    {
        $sum = 0.0;
        foreach ($memberIndexes as $i) {
            $sum += $points[$i]['x'];
        }

        return $sum / max(1, count($memberIndexes));
    }

    /**
     * @param  array{x: float, y: float}  $a
     * @param  array{x: float, y: float}  $b
     */
    private function squaredDistance(array $a, array $b): float
    {
        return ($a['x'] - $b['x']) ** 2 + ($a['y'] - $b['y']) ** 2;
    }

    /**
     * @param  array<int, float>  $a
     * @param  array<int, float>  $b
     */
    private function dot(array $a, array $b): float
    {
        $sum = 0.0;
        $length = count($a);
        for ($i = 0; $i < $length; $i++) {
            $sum += $a[$i] * $b[$i];
        }

        return $sum;
    }

    /** @param array<int, float> $vector */
    private function norm(array $vector): float
    {
        return sqrt($this->dot($vector, $vector));
    }

    /**
     * @param  array<int, float>  $vector
     * @return array<int, float>|null
     */
    private function normalize(array $vector): ?array
    {
        $norm = $this->norm($vector);
        if ($norm < 1e-12) {
            return null;
        }

        return array_map(fn (float $value): float => $value / $norm, $vector);
    }

    /**
     * @param  array<int, float>  $a
     * @param  array<int, float>  $b
     * @return array<int, float>
     */
    private function subtract(array $a, array $b): array
    {
        $result = [];
        foreach ($a as $i => $value) {
            $result[$i] = $value - $b[$i];
        }

        return $result;
    }

    /**
     * @param  array<int, float>  $a
     * @param  array<int, float>  $b
     * @return array<int, float>
     */
    private function add(array $a, array $b): array
    {
        $result = [];
        foreach ($a as $i => $value) {
            $result[$i] = $value + $b[$i];
        }

        return $result;
    }

    /**
     * @param  array<int, float>  $vector
     * @param  array<int, float>  $axis
     * @return array<int, float>|null
     */
    private function orthogonalize(array $vector, array $axis): ?array
    {
        $factor = $this->dot($vector, $axis);
        $result = [];
        foreach ($vector as $i => $value) {
            $result[$i] = $value - $factor * $axis[$i];
        }

        return $this->normalize($result);
    }

    /**
     * @param  array<int, float>  $vector
     * @return array<int, float>
     */
    private function canonicalSign(array $vector): array
    {
        $largest = 0.0;
        $sign = 1.0;
        foreach ($vector as $value) {
            if (abs($value) > $largest + 1e-12) {
                $largest = abs($value);
                $sign = $value >= 0 ? 1.0 : -1.0;
            }
        }

        return array_map(fn (float $value): float => $value * $sign, $vector);
    }

    /**
     * @return array<int, float>
     */
    private function basisVector(int $length, int $index): array
    {
        $vector = array_fill(0, $length, 0.0);
        $vector[$index] = 1.0;

        return $vector;
    }
}
