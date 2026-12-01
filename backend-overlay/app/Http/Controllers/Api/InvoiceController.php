<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

class InvoiceController extends Controller
{
    public function download(Request $r, Order $order)
    {
        $u = $r->user();
        abort_unless($u->isStaff() || $order->user_id === $u->id, 403);
        abort_if(in_array($order->status, ['pending', 'cancelled']), 422, 'The invoice is available once the order is confirmed.');
        abort_if($order->rate === null, 422, 'This order has no rate. Set the rate first.');

        if (! $order->invoice_no) {
            $order->update([
                'invoice_no' => 'INV-' . now()->format('Y') . '-' . str_pad($order->id, 4, '0', STR_PAD_LEFT),
                'invoice_date' => now(),
            ]);
        }

        $order->load('user.company');
        $buyer = $order->user->company;
        $taxable = (float) $order->amount;
        $gst = round($taxable * $order->gst_percent / 100, 2);
        // Same state -> CGST + SGST, different state -> IGST
        $intra = strcasecmp(trim($buyer->state ?? ''), config('company.state')) === 0;

        return Pdf::loadView('invoice', [
            'order' => $order, 'buyer' => $buyer, 'seller' => config('company'),
            'taxable' => $taxable, 'gst' => $gst, 'total' => $taxable + $gst, 'intra' => $intra,
        ])->stream($order->invoice_no . '.pdf');
    }
}
