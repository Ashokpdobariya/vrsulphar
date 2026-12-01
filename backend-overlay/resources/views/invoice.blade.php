<!doctype html>
<html><head><meta charset="utf-8">
<style>
  body{font-family:DejaVu Sans,sans-serif;font-size:11px;color:#15211b}
  h1{font-size:20px;margin:0}.muted{color:#66756c}
  table{width:100%;border-collapse:collapse}
  .head td{vertical-align:top}.r{text-align:right}
  .items th{background:#16342a;color:#fff;padding:6px;text-align:left;font-size:10px}
  .items td{border-bottom:1px solid #d8e0da;padding:6px}
  .tot td{padding:4px 6px}.grand td{font-weight:bold;font-size:13px;border-top:2px solid #16342a}
  .box{border:1px solid #d8e0da;padding:8px;margin:14px 0}
</style></head>
<body>
<table class="head"><tr>
  <td><h1>{{ $seller['name'] }}</h1>
    {{ $seller['address'] }}<br>
    GSTIN: {{ $seller['gst'] }} @if($seller['licence']) | Licence: {{ $seller['licence'] }} @endif<br>
    {{ $seller['phone'] }} {{ $seller['email'] }}</td>
  <td class="r"><h1>TAX INVOICE</h1>
    No: <b>{{ $order->invoice_no }}</b><br>
    Date: {{ \Illuminate\Support\Carbon::parse($order->invoice_date)->format('d M Y') }}<br>
    Order: {{ $order->order_no }}</td>
</tr></table>

<div class="box">
  <b>Bill to</b><br>
  {{ $buyer->company_name ?? $order->user->company_name ?? $order->user->name }}<br>
  {{ $buyer->address ?? $order->user->address }}
  {{ $buyer?->city }} {{ $buyer?->state }} {{ $buyer?->pincode }}<br>
  @if($buyer?->gst_no) GSTIN: {{ $buyer->gst_no }}<br>@endif
  Mobile: {{ $order->user->mobile }}
</div>

<table class="items">
  <tr><th>Product</th><th>HSN</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">GST %</th><th class="r">Taxable (Rs.)</th></tr>
  <tr>
    <td>{{ $order->product }}</td>
    <td>{{ \App\Models\Product::find($order->product_id)?->hsn_code }}</td>
    <td class="r">{{ rtrim(rtrim($order->quantity, '0'), '.') }} {{ $order->unit }}</td>
    <td class="r">{{ number_format($order->rate, 2) }}</td>
    <td class="r">{{ rtrim(rtrim($order->gst_percent, '0'), '.') }}</td>
    <td class="r">{{ number_format($taxable, 2) }}</td>
  </tr>
</table>

<table class="tot" style="width:46%;margin-left:54%;margin-top:10px">
  <tr><td>Taxable value</td><td class="r">{{ number_format($taxable, 2) }}</td></tr>
  @if($intra)
    <tr><td>CGST ({{ $order->gst_percent / 2 }}%)</td><td class="r">{{ number_format($gst / 2, 2) }}</td></tr>
    <tr><td>SGST ({{ $order->gst_percent / 2 }}%)</td><td class="r">{{ number_format($gst / 2, 2) }}</td></tr>
  @else
    <tr><td>IGST ({{ $order->gst_percent + 0 }}%)</td><td class="r">{{ number_format($gst, 2) }}</td></tr>
  @endif
  <tr class="grand"><td>Total</td><td class="r">Rs. {{ number_format($total, 2) }}</td></tr>
</table>

<p class="muted" style="margin-top:30px"><b>Bank details:</b> {{ $seller['bank'] }}</p>
<p class="muted">This is a computer-generated invoice. For pesticides, sale is subject to the Insecticides Act, 1968.</p>
<p class="r" style="margin-top:40px">For {{ $seller['name'] }}<br><br>Authorised signatory</p>
</body></html>
