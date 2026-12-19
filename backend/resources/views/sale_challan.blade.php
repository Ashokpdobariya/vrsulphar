<!doctype html>
<html><head><meta charset="utf-8">
<style>
  body{font-family:DejaVu Sans,sans-serif;font-size:11px;color:#15211b}
  h1{font-size:20px;margin:0}.muted{color:#66756c}.r{text-align:right}
  table{width:100%;border-collapse:collapse}
  .head td{vertical-align:top}
  .box{border:1px solid #d8e0da;padding:8px;margin:12px 0}
  .box td{padding:2px 4px;vertical-align:top}
  .items th{background:#16342a;color:#fff;padding:6px;text-align:left;font-size:10px}
  .items td{border-bottom:1px solid #d8e0da;padding:7px 6px}
  .sign td{padding-top:48px;text-align:center;font-size:10px;color:#66756c}
</style></head>
<body>
<table class="head"><tr>
  <td><h1>{{ $seller['name'] }}</h1>
    {{ $seller['address'] }}<br>
    GSTIN: {{ $seller['gst'] }} @if($seller['licence']) | Licence: {{ $seller['licence'] }} @endif<br>
    {{ $seller['phone'] }} {{ $seller['email'] }}</td>
  <td class="r"><h1>DELIVERY CHALLAN</h1>
    No: <b>{{ $sale->sale_no }}</b><br>
    Date: {{ $sale->sale_date->format('d M Y') }}</td>
</tr></table>

<div class="box">
  <b>Sold to (Consignee)</b><br>
  <b>{{ $sale->company_name }}</b><br>
  @if($sale->owner_name) Owner: {{ $sale->owner_name }}<br>@endif
  @if($sale->mobile) Mobile: {{ $sale->mobile }}<br>@endif
  @if($sale->gst_no) GSTIN: {{ $sale->gst_no }} @endif
</div>

<table class="items">
  <tr><th>Description</th><th>Batch no.</th><th class="r">Bags</th><th class="r">Quantity (kg)</th><th class="r">Quantity (ton)</th></tr>
  <tr>
    <td>Sulphur @if($sale->grade) {{ $sale->grade }}% @endif</td>
    <td>{{ $sale->batch_no ?: '-' }}</td>
    <td class="r">{{ number_format($sale->bags) }}</td>
    <td class="r">{{ number_format($sale->total_kg, 2) }}</td>
    <td class="r">{{ number_format($sale->total_kg / 1000, 3) }}</td>
  </tr>
</table>

<div class="box">
  <b>Transport details</b>
  <table>
    <tr><td width="25%">Vehicle no.</td><td><b>{{ $sale->vehicle_no ?: '-' }}</b></td></tr>
    <tr><td>Driver</td><td>{{ $sale->driver_name ?: '-' }} @if($sale->driver_mobile) ({{ $sale->driver_mobile }}) @endif</td></tr>
    <tr><td>Transporter</td><td>{{ $sale->transporter_name ?: '-' }} @if($sale->transporter_mobile) ({{ $sale->transporter_mobile }}) @endif</td></tr>
  </table>
</div>

@if($sale->notes)<p class="muted">Notes: {{ $sale->notes }}</p>@endif

<table class="sign"><tr>
  <td>Prepared by</td><td>Driver signature</td><td>Receiver signature and stamp</td>
</tr></table>

<p class="muted" style="margin-top:24px">This is a delivery challan for the movement of goods. It is not a tax invoice.</p>
</body></html>
