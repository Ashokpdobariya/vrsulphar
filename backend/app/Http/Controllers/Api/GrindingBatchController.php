<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GrindingBatch;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class GrindingBatchController extends Controller
{
    public function index(Request $r)
    {
        $base = GrindingBatch::query()
            ->when($r->q, fn ($q, $s) => $q->where(fn ($w) => $w->where('batch_no', 'like', "%$s%")
                ->orWhere('notes', 'like', "%$s%")->orWhere('operator', 'like', "%$s%")->orWhere('machine_no', 'like', "%$s%")))
            ->when($r->from, fn ($q, $d) => $q->whereDate('batch_date', '>=', $d))
            ->when($r->to, fn ($q, $d) => $q->whereDate('batch_date', '<=', $d))
            ->when($r->grade, fn ($q, $g) => $q->where('grade', $g))
            ->when($r->qc, fn ($q, $s) => $q->where('qc_status', $s));

        // "Ready" stock counts only batches that passed the quality check
        $summary = (clone $base)->selectRaw("COUNT(*) as batches, COALESCE(SUM(raw_material_kg),0) as raw_kg,
            COALESCE(SUM(CASE WHEN qc_status = 'pass' THEN output_kg ELSE 0 END),0) as pass_kg,
            COALESCE(SUM(bags_filled),0) as bags")->first();

        $byGrade = (clone $base)->where('qc_status', 'pass')->whereNotNull('grade')->groupBy('grade')->orderBy('grade')
            ->selectRaw('grade, COUNT(*) as batches, COALESCE(SUM(output_kg),0) as kg')->get();

        $list = $base->orderByDesc('batch_date')->orderByDesc('id')->paginate(15);

        return response()->json($list->toArray() + ['summary' => $summary, 'by_grade' => $byGrade]);
    }

    public function store(Request $r)
    {
        $data = $this->prepare($r, $r->validate($this->rules()));
        $data['batch_no'] = $data['batch_no'] ?? $this->nextBatchNo($data['batch_date']);
        $data['created_by'] = $r->user()->id;

        return response()->json(GrindingBatch::create($data), 201);
    }

    public function update(Request $r, GrindingBatch $batch)
    {
        $data = $this->prepare($r, $r->validate($this->rules($batch->id)), $batch);
        if (empty($data['batch_no'])) unset($data['batch_no']);   // keep the old number
        $batch->update($data);

        return $batch->fresh();
    }

    public function destroy(GrindingBatch $batch)
    {
        $this->deleteFile($batch->report_file);
        $batch->delete();
        return response()->noContent();
    }

    // defaults + lab report file
    private function prepare(Request $r, array $data, ?GrindingBatch $old = null): array
    {
        foreach (['started_at', 'ended_at'] as $k) {
            $data[$k] = ! empty($data[$k]) ? \Carbon\Carbon::parse($data[$k])->format('Y-m-d H:i:s') : null;
        }
        if ($data['started_at'] && $data['ended_at'] && $data['ended_at'] < $data['started_at']) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'ended_at' => 'The end time cannot be before the start time.',
            ]);
        }
        $data['bags_filled'] = $data['bags_filled'] ?? 0;
      //  $data['suspension_unit'] = $data['suspension_unit'] ?? 'kg';
        $data['fineness_unit'] = $data['fineness_unit'] ?? 'micron';
        $data['qc_status'] = $data['qc_status'] ?? 'hold';
        $data['retention_sample'] = $r->boolean('retention_sample');

        unset($data['report'], $data['remove_report']);
        if ($r->hasFile('report')) {
            $file = $r->file('report');
            $name = Str::random(24) . '.' . $file->extension();
            $file->move(public_path('uploads/grinding'), $name);
            $this->deleteFile($old?->report_file);
            $data['report_file'] = $name;
        } elseif ($old && $r->boolean('remove_report')) {
            $this->deleteFile($old->report_file);
            $data['report_file'] = null;
        }
        return $data;
    }

    private function deleteFile(?string $name): void
    {
        if ($name) @unlink(public_path('uploads/grinding/' . $name));
    }

    // GR-261204-01, GR-261204-02 ...
    private function nextBatchNo(string $date): string
    {
        $prefix = 'GR-' . date('ymd', strtotime($date)) . '-';
        $n = GrindingBatch::where('batch_no', 'like', $prefix . '%')->count() + 1;
        while (GrindingBatch::where('batch_no', $prefix . str_pad($n, 2, '0', STR_PAD_LEFT))->exists()) $n++;
        return $prefix . str_pad($n, 2, '0', STR_PAD_LEFT);
    }

    private function rules($id = null): array
    {
        return [
            'batch_no' => ['nullable', 'string', 'max:40', Rule::unique('grinding_batches', 'batch_no')->ignore($id)],
            'batch_date' => 'required|date',
            'grade' => 'nullable|in:80,90,95',
            'product_type' => 'nullable|string|max:30',
            'machine_no' => 'nullable|string|max:50',
            'operator' => 'nullable|string|max:100',
            'packing_type' => 'nullable|string|max:60',
            'started_at' => 'nullable|date',
            'ended_at' => 'nullable|date',
            'raw_material_kg' => 'required|numeric|min:0.01',
            'heat_temp' => 'nullable|numeric|min:0|max:1000',
            'moisture_percent' => 'nullable|numeric|min:0|max:100',
            'bags_filled' => 'nullable|integer|min:0',
            'bag_weight_kg' => 'nullable|numeric|min:0',
            'output_kg' => 'nullable|numeric|min:0',

            'lab_sulphur_percent' => 'nullable|numeric|min:0|max:100',
            'qc_status' => 'nullable|in:pass,hold,fail',
            'fineness_value' => 'nullable|numeric|min:0',
            'fineness_unit' => 'nullable|in:micron,mesh',
            'suspensibility_percent' => 'nullable|numeric|min:0|max:100',
            'wettability_sec' => 'nullable|numeric|min:0',
            'wet_sieve_residue_percent' => 'nullable|numeric|min:0|max:100',
            'ph' => 'nullable|numeric|min:0|max:14',
            'bulk_density' => 'nullable|numeric|min:0',
            'appearance' => 'nullable|string|max:150',

            'sulphur_kg' => 'nullable|numeric|min:0',
            'bentonite_kg' => 'nullable|numeric|min:0',
            'wetting_agent_kg' => 'nullable|numeric|min:0',
            'dispersing_agent_kg' => 'nullable|numeric|min:0',
            'supplier' => 'nullable|string|max:150',
            'raw_lot_no' => 'nullable|string|max:60',

            'mfg_date' => 'nullable|date',
            'expiry_date' => 'nullable|date',
            'retention_sample' => 'nullable|boolean',
            'report' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp|max:2048',
            'remove_report' => 'nullable|boolean',
            'notes' => 'nullable|string|max:500',
        ];
    }
}
