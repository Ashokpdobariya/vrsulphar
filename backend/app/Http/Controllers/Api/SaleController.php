<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GrindingBatch;
use App\Models\Sale;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SaleController extends Controller
{
    public function index(Request $r)
    {
        $base = Sale::query()
            ->when($r->q, fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('company_name', 'like', "%$s%")->orWhere('owner_name', 'like', "%$s%")
                ->orWhere('mobile', 'like', "%$s%")->orWhere('gst_no', 'like', "%$s%")
                ->orWhere('batch_no', 'like', "%$s%")->orWhere('vehicle_no', 'like', "%$s%")
                ->orWhere('sale_no', 'like', "%$s%")))
            ->when($r->from, fn ($q, $d) => $q->whereDate('sale_date', '>=', $d))
            ->when($r->to, fn ($q, $d) => $q->whereDate('sale_date', '<=', $d))
            ->when($r->grade, fn ($q, $g) => $q->where('grade', $g));

        $summary = (clone $base)->selectRaw('COUNT(*) as sales, COALESCE(SUM(bags),0) as bags, COALESCE(SUM(total_kg),0) as total_kg')->first();
        $byGrade = (clone $base)->whereNotNull('grade')->groupBy('grade')->orderBy('grade')
            ->selectRaw('grade, COUNT(*) as sales, COALESCE(SUM(total_kg),0) as kg')->get();
        $list = $base->orderByDesc('sale_date')->orderByDesc('id')->paginate(15);

        return response()->json($list->toArray() + ['summary' => $summary, 'by_grade' => $byGrade]);
    }

    public function store(Request $r)
    {
        $this->normalize($r);
        $data = $this->prepare($r, $r->validate($this->rules()));
        $data['sale_no'] = $this->nextSaleNo($data['sale_date']);
        $data['created_by'] = $r->user()->id;

        return response()->json(Sale::create($data), 201);
    }

    public function update(Request $r, Sale $sale)
    {
        $this->normalize($r);
        $sale->update($this->prepare($r, $r->validate($this->rules()), $sale));

        return $sale->fresh();
    }

    public function destroy(Sale $sale)
    {
        $this->deleteFile($sale->challan_file);
        $sale->delete();
        return response()->noContent();
    }

    // Dropdown for "Batch no.": grinding batches with ready sulphur, and how much is still unsold
    public function batchOptions(Request $r)
    {
        $sold = Sale::whereNotNull('batch_no')
            ->when($r->exclude, fn ($q, $id) => $q->where('id', '!=', $id))   // when editing, do not count this sale itself
            ->groupBy('batch_no')->selectRaw('batch_no, SUM(total_kg) as kg')->pluck('kg', 'batch_no');

        return GrindingBatch::where('output_kg', '>', 0)->orderByDesc('batch_date')->orderByDesc('id')->limit(200)
            ->get(['batch_no', 'batch_date', 'grade', 'qc_status', 'output_kg'])
            ->map(function ($b) use ($sold) {
                $soldKg = (float) ($sold[$b->batch_no] ?? 0);
                return [
                    'batch_no' => $b->batch_no,
                    'batch_date' => $b->batch_date?->format('Y-m-d'),
                    'grade' => $b->grade,
                    'qc_status' => $b->qc_status,
                    'ready_kg' => (float) $b->output_kg,
                    'sold_kg' => $soldKg,
                    'remaining_kg' => round((float) $b->output_kg - $soldKg, 2),
                ];
            })->values();
    }

    // Suggestions for "Company name": registered customers with owner, mobile and GST
    public function customers(Request $r)
    {
        $s = trim((string) $r->q);

        return User::query()
            ->leftJoin('companies', 'companies.user_id', '=', 'users.id')
            ->where('users.role', 'user')
            ->when($s !== '', fn ($q) => $q->where(fn ($w) => $w
                ->where('users.company_name', 'like', "%$s%")->orWhere('companies.company_name', 'like', "%$s%")
                ->orWhere('users.name', 'like', "%$s%")->orWhere('users.mobile', 'like', "%$s%")))
            ->orderBy('users.company_name')->limit(8)
            ->get(['users.id', 'users.name', 'users.mobile', 'users.company_name as user_company', 'companies.company_name as company_company', 'companies.gst_no'])
            ->map(fn ($u) => [
                'id' => $u->id,
                'company_name' => $u->company_company ?: $u->user_company,
                'owner_name' => $u->name,
                'mobile' => $u->mobile,
                'gst_no' => $u->gst_no,
            ])->filter(fn ($c) => $c['company_name'])->values();
    }

    // Delivery challan / sale bill as PDF
    public function pdf(Sale $sale)
    {
        return Pdf::loadView('sale_challan', ['sale' => $sale, 'seller' => config('company')])
            ->stream($sale->sale_no . '.pdf');
    }

    // GST and vehicle number: capital letters, no spaces
    private function normalize(Request $r): void
    {
        $r->merge([
            'gst_no' => strtoupper(str_replace(' ', '', (string) $r->gst_no)),
            'vehicle_no' => strtoupper(str_replace([' ', '-'], '', (string) $r->vehicle_no)),
        ]);
    }

    private function prepare(Request $r, array $data, ?Sale $old = null): array
    {
        $data['bags'] = $data['bags'] ?? 0;
        $data['gst_no'] = $data['gst_no'] ?: null;
        $data['vehicle_no'] = $data['vehicle_no'] ?: null;

        unset($data['challan'], $data['remove_challan']);
        if ($r->hasFile('challan')) {
            $file = $r->file('challan');
            $name = Str::random(24) . '.' . $file->extension();
            $file->move(public_path('uploads/challan'), $name);
            $this->deleteFile($old?->challan_file);
            $data['challan_file'] = $name;
        } elseif ($old && $r->boolean('remove_challan')) {
            $this->deleteFile($old->challan_file);
            $data['challan_file'] = null;
        }
        return $data;
    }

    private function deleteFile(?string $name): void
    {
        if ($name) @unlink(public_path('uploads/challan/' . $name));
    }

    // SL-261216-01, SL-261216-02 ...
    private function nextSaleNo(string $date): string
    {
        $prefix = 'SL-' . date('ymd', strtotime($date)) . '-';
        $n = Sale::where('sale_no', 'like', $prefix . '%')->count() + 1;
        while (Sale::where('sale_no', $prefix . str_pad($n, 2, '0', STR_PAD_LEFT))->exists()) $n++;
        return $prefix . str_pad($n, 2, '0', STR_PAD_LEFT);
    }

    private function rules(): array
    {
        return [
            'sale_date' => 'required|date',
            'company_name' => 'required|string|max:150',
            'owner_name' => 'nullable|string|max:120',
            'mobile' => 'nullable|digits:10',
            'gst_no' => ['nullable', 'regex:/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/'],
            'batch_no' => 'nullable|string|max:60',
            'grade' => 'nullable|in:80,90,95',
            'bags' => 'nullable|integer|min:0',
            'total_kg' => 'required|numeric|min:0.01',

            'vehicle_no' => 'nullable|string|max:20',
            'driver_name' => 'nullable|string|max:100',
            'driver_mobile' => 'nullable|digits:10',
            'transporter_name' => 'nullable|string|max:150',
            'transporter_mobile' => 'nullable|digits:10',
            'challan' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp|max:2048',
            'remove_challan' => 'nullable|boolean',
            'notes' => 'nullable|string|max:500',
        ];
    }
}
