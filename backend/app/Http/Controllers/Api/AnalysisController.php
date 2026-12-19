<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GrindingBatch;

class AnalysisController extends Controller
{
    // the parameters that are compared with the passed batches
    private const METRICS = [
        'heat_temp' => ['Heat', '°C'],
        'moisture_percent' => ['Moisture', '%'],
        'fineness_value' => ['Fineness', ''],
        'suspensibility_percent' => ['Suspensibility', '%'],
        'bulk_density' => ['Bulk density', ''],
        'ph' => ['pH', ''],
        'raw_material_kg' => ['Raw material', 'kg'],
        'duration_hours' => ['Time taken', 'hours'],   // end time minus start time
    ];

    // list of batches whose QC status is "fail"
    public function failed()
    {
        return GrindingBatch::where('qc_status', 'fail')
            ->orderByDesc('batch_date')->orderByDesc('id')->limit(200)
            ->get(['id', 'batch_no', 'batch_date', 'grade', 'product_type', 'lab_sulphur_percent'])
            ->map(fn ($b) => [
                'id' => $b->id,
                'batch_no' => $b->batch_no,
                'batch_date' => $b->batch_date?->format('Y-m-d'),
                'grade' => $b->grade,
                'product_type' => $b->product_type,
                'lab_sulphur_percent' => $b->lab_sulphur_percent === null ? null : (float) $b->lab_sulphur_percent,
            ])->values();
    }

    // one failed batch compared with the last 10 passed batches of the same grade (and product type)
    public function show(GrindingBatch $batch)
    {
        [$passed, $fallback] = $this->passedGroup($batch);
        $unit = $batch->fineness_unit ?: 'micron';

        $metrics = [];
        $scores = [];
        foreach (self::METRICS as $key => [$label, $metricUnit]) {
            $failedVal = $this->value($batch, $key);

            // fineness can only be compared when the unit (micron / mesh) is the same
            $rows = $key === 'fineness_value' ? $passed->where('fineness_unit', $unit) : $passed;
            $series = $rows->map(fn ($p) => [
                'batch_no' => $p->batch_no,
                'value' => $this->value($p, $key),
            ])->values()->all();
            $values = array_values(array_filter(array_column($series, 'value'), fn ($v) => $v !== null));
            [$n, $mean, $std] = $this->stats($values);

            $z = null;
            $status = 'no_data';
            $direction = null;
            if ($failedVal !== null && $n >= 3) {
                // distance from the average of passed batches, in "normal spread" units
                $scale = max($std, abs($mean) * 0.03, 0.000001);
                $z = ($failedVal - $mean) / $scale;
                $direction = $z >= 0 ? 'high' : 'low';
                $status = abs($z) < 1 ? 'normal' : $direction;

                $bad = $this->badness($key, $z, $unit);
                if ($bad >= 1.0) {
                    $scores[$key] = ['score' => $bad, 'direction' => $direction, 'label' => $label,
                        'value' => $failedVal, 'reference' => $mean, 'z' => round($z, 1)];
                }
            } elseif ($failedVal !== null) {
                $status = 'few_data';
            }

            $metrics[] = [
                'key' => $key,
                'label' => $label,
                'unit' => $key === 'fineness_value' ? $unit : $metricUnit,
                'failed_value' => $failedVal,
                'n' => $n,
                'mean' => $mean,
                'std' => $std,
                'min' => $values ? min($values) : null,
                'max' => $values ? max($values) : null,
                'z' => $z === null ? null : round($z, 1),
                'status' => $status,
                'series' => $series,
            ];
        }

        // lab result below the grade is a direct reason
        if ($batch->grade !== null && $batch->lab_sulphur_percent !== null
            && (float) $batch->lab_sulphur_percent < (float) $batch->grade) {
            $short = (float) $batch->grade - (float) $batch->lab_sulphur_percent;
            $scores['lab_sulphur_percent'] = ['score' => max(1.0, $short * 2), 'direction' => 'low', 'label' => 'Sulphur content (lab)',
                'value' => (float) $batch->lab_sulphur_percent, 'reference' => (float) $batch->grade, 'z' => null];
        }

        // relative share of every parameter that is clearly outside the normal range
        $total = array_sum(array_column($scores, 'score'));
        $reasons = [];
        foreach ($scores as $key => $s) {
            $reasons[] = [
                'key' => $key,
                'label' => $s['label'],
                'direction' => $s['direction'],
                'value' => $s['value'],
                'reference' => $s['reference'],
                'z' => $s['z'],
                'probability' => (int) round($s['score'] / $total * 100),
            ];
        }
        usort($reasons, fn ($a, $b) => $b['probability'] <=> $a['probability']);

        // machine / operator / supplier / lot: was it also used in the passed batches?
        $context = [];
        foreach (['machine_no' => 'Machine', 'operator' => 'Operator', 'supplier' => 'Raw material supplier', 'raw_lot_no' => 'Raw material lot'] as $k => $label) {
            $v = $batch->{$k};
            if (! $v) continue;
            $context[] = [
                'label' => $label,
                'value' => $v,
                'passed_with_same' => $passed->where($k, $v)->count(),
                'passed_total' => $passed->count(),
            ];
        }

        $count = $passed->count();
        return response()->json([
            'batch' => [
                'id' => $batch->id,
                'batch_no' => $batch->batch_no,
                'batch_date' => $batch->batch_date?->format('Y-m-d'),
                'grade' => $batch->grade,
                'product_type' => $batch->product_type,
                'qc_status' => $batch->qc_status,
                'lab_sulphur_percent' => $batch->lab_sulphur_percent === null ? null : (float) $batch->lab_sulphur_percent,
                'fineness_unit' => $unit,
                'notes' => $batch->notes,
            ],
            'group' => ['grade' => $batch->grade, 'product_type' => $batch->product_type, 'count' => $count, 'fallback' => $fallback],
            'confidence' => $count >= 6 ? 'good' : ($count >= 3 ? 'medium' : 'low'),
            'metrics' => $metrics,
            'reasons' => $reasons,
            'context' => $context,
        ]);
    }

    // last 10 passed batches of the same grade (and product type), produced before this one
    private function passedGroup(GrindingBatch $b): array
    {
        $base = GrindingBatch::where('qc_status', 'pass')->where('id', '!=', $b->id)
            ->when($b->grade, fn ($q, $g) => $q->where('grade', $g))
            ->when($b->product_type, fn ($q, $t) => $q->where('product_type', $t));

        $date = $b->batch_date->toDateString();
        $before = (clone $base)
            ->where(fn ($w) => $w->where('batch_date', '<', $date)
                ->orWhere(fn ($x) => $x->where('batch_date', $date)->where('id', '<', $b->id)))
            ->orderByDesc('batch_date')->orderByDesc('id')->limit(10)->get();

        if ($before->count() >= 3) return [$before->reverse()->values(), false];

        // too few earlier batches: use the latest passed batches of any date
        $any = $base->orderByDesc('batch_date')->orderByDesc('id')->limit(10)->get();
        return [$any->reverse()->values(), true];
    }

    // value of one parameter for a batch; "Time taken" is calculated from the start and end time
    private function value(GrindingBatch $b, string $key): ?float
    {
        if ($key === 'duration_hours') {
            if (! $b->started_at || ! $b->ended_at) return null;
            $secs = strtotime($b->ended_at) - strtotime($b->started_at);
            return $secs > 0 ? round($secs / 3600, 2) : null;
        }
        return $b->{$key} === null ? null : (float) $b->{$key};
    }

    private function stats(array $v): array
    {
        $n = count($v);
        if ($n === 0) return [0, null, null];
        $mean = array_sum($v) / $n;
        $var = $n > 1 ? array_sum(array_map(fn ($x) => ($x - $mean) ** 2, $v)) / ($n - 1) : 0;
        return [$n, $mean, sqrt($var)];
    }

    // how "bad" a deviation is: the harmful direction counts fully, the other direction counts less
    private function badness(string $key, float $z, string $unit): float
    {
        $abs = abs($z);
        return match ($key) {
            'moisture_percent' => $z > 0 ? $abs : 0.4 * $abs,
            'fineness_value' => $unit === 'mesh' ? ($z < 0 ? $abs : 0.4 * $abs) : ($z > 0 ? $abs : 0.4 * $abs),
            'suspensibility_percent' => $z < 0 ? $abs : 0.4 * $abs,
            default => $abs,   // heat, density, pH: too high and too low are both a problem
        };
    }
}
